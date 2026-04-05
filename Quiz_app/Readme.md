Open a terminal in your project root:
/quiz-app

Install dependencies once:
npm install

Make sure your environment file exists at the project root:
.env

Put these variables in .env:
MONGODB_URI=your_mongodb_atlas_connection_string
SESSION_SECRET=replace_this_with_a_long_random_secret_value

Start the backend API server (Terminal 1):
npm run dev

Start the frontend server (Terminal 2):
npm run dev:frontend

Open the app in your browser:
http://localhost:5500/login.html

Use these pages:

Login: http://localhost:5500/login.html
Register: http://localhost:5500/register.html
Quiz dashboard: http://localhost:5500/index.html
Admin: http://localhost:5500/admin.html

If admin page says access denied:

Promote your user in MongoDB by setting is_admin to true
Log out and log in again so session updates
If you get port already in use:
Stop old Node processes, then rerun steps 5 and 6
Quick check commands (optional):

Backend health: open http://localhost:3000/api/categories
Frontend health: open http://localhost:5500/login.html