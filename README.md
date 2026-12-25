# Smart Task & Notes Manager — MERN Week 2

**Student:** Surajkumar Gond  
**Branch:** Computer Engineering  
**Institution:** Smt. Indira Gandhi College of Engineering, Ghansoli  
**Course:** Skill Nexis — Full Stack Web Development (MERN)

## Objective
Learn React components, props, state, routing and CSS modules, then implement a MongoDB-backed REST API with Express, Node.js, bcrypt password hashing and JWT authentication. This integrated project covers both Week 2 study sheets.

## Features and assignment mapping
| Requirement | Implementation |
|---|---|
| Product information component | Home page `ProductCard` |
| Props and state | Product name, price and description props; quantity state |
| React To-Do add/delete | Practice To-Do page, no backend required |
| React Router | Home, Practice, Tasks, Notes, Login routes |
| CSS modules | `frontend/src/App.module.css` |
| To-Do REST API | `/api/tasks` CRUD; task completion update |
| MongoDB and Mongoose | User, Task and Note schemas |
| Registration and login | `/api/auth/register` and `/api/auth/login` |
| bcrypt and JWT | Salted password hash; signed token with one-hour expiry |
| Notes App Backend | `/api/notes` CRUD with owner-specific authorization |
| Postman testing | Import `Week2_Postman_Collection.json` |

## Architecture
```
React + React Router + CSS Modules
              |
        HTTP / JSON + JWT
              |
       Node.js + Express
              |
          Mongoose
              |
           MongoDB
```

## Run locally (on a computer)
Requirements: Node.js 22 or compatible newer LTS, npm, and a running local MongoDB instance or MongoDB Atlas connection. Use an editor and two terminals.

1. Extract the ZIP. Open the `mern-week2` folder.
2. Open the backend folder in terminal 1:
   ```sh
   cd backend
   npm install
   cp .env.example .env
   ```
   Windows PowerShell: `Copy-Item .env.example .env` instead of `cp` if needed. Open `.env` and set `MONGO_URI` to your database URI. Generate a unique secret using `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and paste it after `JWT_SECRET=`. Never upload your `.env` or database credentials. Ensure MongoDB is running.
   ```sh
   npm start
   ```
3. In terminal 2, starting from the project root:
   ```sh
   cd frontend
   npm install
   npm run dev
   ```
4. Visit `http://localhost:5173`. The Home and Practice To-Do pages work without the backend after frontend dependencies are installed. Register a test account to use Tasks and Notes. Login sessions are held in React memory and reset on refresh. The backend is required for database features.

## REST API reference
Base URL: `http://localhost:5000/api`. Protected routes require `Authorization: Bearer <token>`.

| Method | Path | Purpose | Auth |
|---|---|---|---|
| GET | /health | Server status | No |
| POST | /auth/register | Create account | No |
| POST | /auth/login | Get JWT | No |
| GET | /tasks | List tasks | Yes |
| POST | /tasks | Add task | Yes |
| GET | /tasks/:id | Read task | Yes |
| PUT | /tasks/:id | Update title/completion | Yes |
| DELETE | /tasks/:id | Delete task | Yes |
| GET | /notes | List notes | Yes |
| POST | /notes | Add note | Yes |
| GET | /notes/:id | Read note | Yes |
| PUT | /notes/:id | Update note | Yes |
| DELETE | /notes/:id | Delete note | Yes |

Register with `{ "name": "Demo Student", "email": "demo@example.com", "password": "DemoPass123!" }` (sample local credentials only). Login with email and password. Example task body: `{"title":"Study React","completed":false}`. Example note: `{"title":"React","content":"Props pass data to components."}`.

## Postman testing procedure
Import `Week2_Postman_Collection.json`, run Health, Register (change email if already registered), Login, then task and note requests in order. Scripts capture the JWT and record IDs as collection variables. Verify unauthorized access returns 401, duplicate email returns 409, and invalid input returns 400. Delete requests should return 204. Test a second user's token against the first user's task/note IDs; expected result 404. These are expected outcomes and must be verified locally; no live test results are claimed.

## Learning outcomes
- Components are reusable UI blocks; props are input data; state is changeable data managed by React.
- Express routes map HTTP methods to server actions. Mongoose connects and validates MongoDB data.
- bcrypt hashes passwords rather than reversibly encrypting them. JWT verifies a signed identity token; every protected query filters by the logged-in owner.

## Submission
Upload all extracted files and folders to a GitHub repository (do not upload `node_modules` or `.env`). Include `Week2_Assignment_Report.pdf`. Make sure the instructor can access the repo; use a public repo only if appropriate. Copy the repository URL into the Week 2 assignment box. Review the code, run the project and record real output screenshots before submitting if required. This is a learning demo, not production-ready authentication.

## Validation status
Backend and Vite configuration JavaScript syntax checked. Full installation, frontend build, database connection and browser/Postman tests have not been run in the preparation environment; verify them locally using the steps above.
