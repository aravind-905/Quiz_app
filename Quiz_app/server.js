require('dotenv').config();

const express = require('express');
const session = require('express-session');
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const path = require('path');

const app = express();
const PORT = 3000;
const FRONTEND_ORIGIN = process.env.FRONTEND_ORIGIN || 'http://localhost:5500';
const PUBLIC_DIR = path.join(__dirname, 'public');

const userSchema = new mongoose.Schema({
  username: { type: String, unique: true },
  password_hash: String,
  is_admin: { type: Boolean, default: false }
});

const categorySchema = new mongoose.Schema({
  name: { type: String, unique: true }
});

const questionSchema = new mongoose.Schema({
  category_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Category' },
  question_text: String,
  option_a: String,
  option_b: String,
  option_c: String,
  option_d: String,
  correct_option: String
});

const User = mongoose.model('User', userSchema);
const Category = mongoose.model('Category', categorySchema);
const Question = mongoose.model('Question', questionSchema);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  if (req.headers.origin === FRONTEND_ORIGIN) {
    res.header('Access-Control-Allow-Origin', FRONTEND_ORIGIN);
    res.header('Access-Control-Allow-Credentials', 'true');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    res.header('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  }

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }

  return next();
});

app.use(
  session({
    secret: process.env.SESSION_SECRET || 'quiz_app_secret',
    resave: false,
    saveUninitialized: false
  })
);

function requireAdmin(req, res, next) {
  if (req.session && req.session.is_admin === true) {
    return next();
  }

  return res.status(403).json({ error: 'Admin access required.' });
}

app.post('/api/register', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const existingUser = await User.findOne({ username });
    if (existingUser) {
      return res.status(409).json({ error: 'Username already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      username,
      password_hash: passwordHash
    });

    return res.status(201).json({
      _id: user._id,
      username: user.username,
      is_admin: user.is_admin
    });
  } catch (error) {
    return res.status(500).json({ error: 'Registration failed.' });
  }
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }

    const user = await User.findOne({ username });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid credentials.' });
    }

    req.session.userId = user._id.toString();
    req.session.is_admin = user.is_admin;

    return res.json({
      _id: user._id,
      username: user.username,
      is_admin: user.is_admin
    });
  } catch (error) {
    return res.status(500).json({ error: 'Login failed.' });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy((error) => {
    if (error) {
      return res.status(500).json({ error: 'Logout failed.' });
    }

    return res.json({ message: 'Logged out successfully.' });
  });
});

app.get('/api/me', async (req, res) => {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ error: 'Not authenticated.' });
    }

    const user = await User.findById(req.session.userId).select('_id username is_admin');
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    return res.json(user);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch user.' });
  }
});

app.post('/api/categories', requireAdmin, async (req, res) => {
  try {
    await Category.create({ name: req.body.name });
    return res.json({ message: 'Category created successfully.' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create category.' });
  }
});

app.post('/api/questions', requireAdmin, async (req, res) => {
  try {
    await Question.create({
      category_id: req.body.category_id,
      question_text: req.body.question_text,
      option_a: req.body.option_a,
      option_b: req.body.option_b,
      option_c: req.body.option_c,
      option_d: req.body.option_d,
      correct_option: req.body.correct_option
    });

    return res.json({ message: 'Question created successfully.' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to create question.' });
  }
});

app.delete('/api/questions/:id', requireAdmin, async (req, res) => {
  try {
    await Question.findByIdAndDelete(req.params.id);
    return res.json({ message: 'Question deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to delete question.' });
  }
});

app.get('/api/categories', async (req, res) => {
  try {
    const categories = await Category.find();
    return res.json(categories);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch categories.' });
  }
});

app.get('/api/questions/:categoryId', async (req, res) => {
  try {
    const questions = await Question.find({ category_id: req.params.categoryId }).select('-correct_option');
    return res.json(questions);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to fetch questions.' });
  }
});

app.post('/api/submit-quiz', async (req, res) => {
  try {
    const submissions = Array.isArray(req.body) ? req.body : req.body.submissions;

    if (!Array.isArray(submissions)) {
      return res.status(400).json({ error: 'Invalid quiz submission payload.' });
    }

    const questionIds = submissions.map((item) => item.questionId);
    const questions = await Question.find({ _id: { $in: questionIds } }).select('_id correct_option');

    const correctOptionMap = new Map(
      questions.map((question) => [question._id.toString(), question.correct_option])
    );

    let score = 0;
    submissions.forEach((item) => {
      if (correctOptionMap.get(String(item.questionId)) === item.selectedOption) {
        score += 1;
      }
    });

    return res.json({ score });
  } catch (error) {
    return res.status(500).json({ error: 'Failed to submit quiz.' });
  }
});

app.use(express.static(PUBLIC_DIR));

app.get('/', (req, res) => {
  return res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.get('/index', (req, res) => {
  return res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

app.get('/login', (req, res) => {
  return res.sendFile(path.join(PUBLIC_DIR, 'login.html'));
});

app.get('/register', (req, res) => {
  return res.sendFile(path.join(PUBLIC_DIR, 'register.html'));
});

app.get('/admin', (req, res) => {
  if (req.session && req.session.is_admin === true) {
    return res.sendFile(path.join(PUBLIC_DIR, 'admin.html'));
  }

  return res.redirect('/login');
});

app.get('/admin.html', (req, res) => {
  if (req.session && req.session.is_admin === true) {
    return res.sendFile(path.join(PUBLIC_DIR, 'admin.html'));
  }

  return res.redirect('/login');
});

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log('Connected to MongoDB Atlas successfully.');

    app.listen(PORT, () => {
      console.log(`Server running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Failed to connect to MongoDB Atlas:', error.message);
    process.exit(1);
  });
