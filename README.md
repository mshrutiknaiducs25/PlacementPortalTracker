# Placement Tracker and Portal

A Node.js, Express, and MySQL placement management application with student/admin roles, session authentication, job listings, applications, private resume storage, profiles, and live statistics.

## Requirements
- Node.js 18+ and npm
- MySQL 8+
- A modern browser

## Setup
1. Create the database by running `database/schema.sql` in MySQL Workbench.
2. Copy `.env.example` to `.env` and enter your MySQL credentials.
3. Set `SESSION_SECRET` to a long random value (at least 32 characters).
4. Install packages: `npm install`
5. Start development: `npm run dev`
6. Open `http://localhost:3000`

For production, run `npm start` with `NODE_ENV=production`, HTTPS enabled, and a strong session secret.

## Create an administrator
Public registration always creates a student account. Create the first admin from the project directory:
```bash
npm run create-admin -- "Placement Admin" admin@example.com "StrongPassword8" 9876543210
```
Use a unique email and a password of at least 8 characters. Do not share the admin password.

## Folder structure
- `server.js` — Express setup, sessions, security headers, API registration, page delivery
- `config/db.js` — MySQL pool and connection check
- `database/schema.sql` — database and tables
- `middleware/` — authentication, role authorization, secure resume upload
- `routes/` — API route definitions
- `controllers/` — domain logic and parameterized SQL
- `public/css/` — global, auth, and dashboard styling
- `public/js/` — browser-side API interactions
- `views/` — public and authenticated pages
- `uploads/` — private resume files (not served as static assets)
- `scripts/create-admin.js` — admin bootstrap command

## Main API
| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Student registration |
| POST | `/api/auth/login` | Login |
| POST | `/api/auth/logout` | Logout |
| GET | `/api/auth/me` | Current session |
| GET/PUT | `/api/profile` | View/update profile |
| PUT | `/api/profile/password` | Change password |
| GET | `/api/jobs` | Search/list jobs |
| GET | `/api/jobs/:id` | Job details |
| POST/PUT/DELETE | `/api/jobs[/:id]` | Admin job management (DELETE closes a listing) |
| POST | `/api/applications` | Student application |
| GET | `/api/applications/my` | Student applications |
| GET | `/api/applications` | Admin application list |
| PATCH | `/api/applications/:id/status` | Admin status update |
| GET/POST/DELETE | `/api/resume` | Resume metadata/upload/delete |
| GET | `/api/resume/download` | Authorized resume download |
| GET | `/api/statistics/student` | Student statistics |
| GET | `/api/statistics/admin` | Admin statistics |
| GET | `/api/admin/dashboard` | Admin overview |
| GET | `/api/admin/students` | Student directory |
| GET | `/api/admin/students/:id` | Student details and applications |

## Notes on application eligibility
The student enters their CGPA when applying; the server compares it to the listing's minimum CGPA. The portal's registration schema does not store CGPA, so it is not treated as a verified academic record. A future institution-verified CGPA field/integration would be needed for verified eligibility decisions.

## Security and operational notes
- Passwords use bcrypt hashes; passwords and hashes are never returned by APIs.
- Session cookies are HTTP-only and SameSite strict; production cookies require HTTPS.
- Login attempts are rate limited; API input is parameterized and output is escaped in the browser.
- Resume files are stored outside the public directory and are downloadable only by their owner.
- Uploads accept PDF/DOCX up to 5 MB.
- Job deletion closes the listing so existing applications are preserved.
- Status changes are recorded in `application_status_history` inside a transaction.
- State-changing requests require a session-bound CSRF token and pass a same-origin Origin check when the browser supplies it. Deploy behind HTTPS and review your hosting proxy configuration before production use.

## Important limitations
- Automated browser/e2e testing and a live MySQL integration test have not been run in this generated environment. Configure MySQL and follow the manual checks before using real student data.
- Email notifications, institution SSO, verified CGPA import, and audit exports are not part of this implementation.
- Admin/student management is read-only for student records; user deletion is intentionally not exposed.

## Manual smoke-test checklist
1. Run schema, install dependencies, configure `.env`, and start the server.
2. Register a student; verify duplicate email is rejected.
3. Create an admin using the CLI; log in as admin.
4. Add a job, then log in as student and apply with a qualifying CGPA.
5. Try an insufficient CGPA, duplicate application, and closed/expired job.
6. Update application status as admin and verify student status/statistics.
7. Upload, download, replace, and delete a PDF/DOCX resume.
8. Verify role restrictions by attempting admin pages/API as a student.

## Chatbot
Logged-in users see a **Help** button. `server.js` adds it to every page in `views/`.

- Built-in answers: edit the `rules` list in `routes/chatbotRoutes.js`.
- AI answers (optional): set `GEMINI_API_KEY` in `.env` and restart. Unmatched questions are sent to Google.
- Colour: change `--cb-accent` in `public/css/chatbot.css`.
