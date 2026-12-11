# Salon Payroll & Incentive Tracker

Full-stack React + Express.js + MongoDB Atlas application with a **Front View** for daily employee bill logging (date locked to today) and a **Secured Admin Panel** for employee & role management, missed entry logging, analytics dashboard, and monthly payroll.

## Project Structure

- `client/` — React + Vite frontend (`FrontView`, `AdminPanel`, `AdminDashboard`, `AdminEmployees`, `AdminEntries`, `AdminPayroll`)
- `server/` — Express.js + Mongoose backend (`models/`, `routes/`, `middleware/auth.js`, `config/db.js`)
- `api/index.js` & `vercel.json` — Vercel serverless + static hosting configuration

## Local Setup

### 1. Backend (`server/`)
1. Copy `server/.env.example` to `server/.env` and fill in:
   - `MONGODB_URI` (MongoDB Atlas connection string)
   - `JWT_SECRET` (long random string)
   - `ADMIN_USERNAME` and `ADMIN_PASSWORD` (or `ADMIN_PASSWORD_HASH`)
2. Start the backend:
   ```bash
   cd server
   npm install
   npm run dev
   ```

### 2. Frontend (`client/`)
1. (Optional) Copy `client/.env.example` to `client/.env` to set `VITE_SALON_NAME`.
2. Start the frontend:
   ```bash
   cd client
   npm install
   npm run dev
   ```
   Vite proxies `/api/*` requests to `http://localhost:5000`.

## Deploying to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket and import it in Vercel.
2. Add the Environment Variables from `server/.env.example` (`MONGODB_URI`, `JWT_SECRET`, `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `SALON_TZ`) and optionally `VITE_SALON_NAME` in the Vercel project settings.
3. Deploy — `vercel.json` builds `client/` and routes `/api/*` to the Express serverless function in `api/index.js`.
