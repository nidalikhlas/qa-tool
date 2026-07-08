# QA Tool - Programming Q&A Platform

A channel-based system for programming questions and threaded discussion, built with Next.js, Prisma, and PostgreSQL.

[Link to 10-Minute Demo Video](https://drive.google.com/file/d/1ja139AQPWlSx6hhnPU1MC3by3TWjODef/view?usp=sharing)**

## Quick Start (Docker)

This project is fully containerized. You do not need to install Node or Postgres on your local machine to run it.

1. Ensure Docker and Docker Desktop are running.
2. Clone this repository in your pc and open a terminal in the root directory.
3. Run the following command:
   `docker-compose up --build`
4. Wait for the terminal to display `Ready in ...ms` (Next.js is built and running).
5. Open your browser and navigate to: **http://localhost:3000**

*(Note: To shut down the container and clear the database volume, press `Ctrl+C` and run `docker-compose down -v`)*

---

## Default Admin Credentials

The database is automatically seeded upon startup. You can log in immediately using these credentials to test the Admin Moderation features:

* **Display Name:** `Admin`
* **Password:** `admin123`

---

## Ports and Architecture

* **Web Application:** Runs on port `3000`
* **Database:** PostgreSQL runs on port `5432`
* **Framework:** Next.js (App Router)
* **ORM:** Prisma
* **Styling:** Tailwind CSS

---

## Database Migrations & Seeding

When using `docker-compose`, **migrations and seeding are handled automatically**.

If you look at the `docker-compose.yml` file, the web service executes the following command before starting:
`npx prisma db push && npx prisma db seed && npm start`

* `db push` automatically syncs the Prisma schema with the Postgres database.
* `db seed` runs `prisma/seed.ts`, which safely generates the default Admin user and a default "Welcome" channel.

---

## Running Locally (Without Docker)

If you prefer to run the app on bare metal:

1. Ensure a local PostgreSQL instance is running on port 5432.
2. Copy `.env.example` to `.env` and configure your `DATABASE_URL` and `JWT_SECRET`.
3. Install dependencies:
   `npm install`
4. Push the schema to your database and seed it:
   `npx prisma db push`
   `npx prisma db seed`
5. Start the development server:
   `npm run dev`

---

## Features Implemented (Rubric Checklist)

- [x] **Part 1:** Channels, Posts, Threaded Replies (infinite depth), Screenshot Uploads (Max 5MB).
- [x] **Part 2:** Secure session-based Auth (HTTP-only cookies), BCrypt password hashing.
- [x] **Part 2 (Admin):** Dedicated `/admin` dashboard. Admins can delete users, channels, posts, and replies (with confirmation dialogs and safe cascading deletes).
- [x] **Part 3:** Upvote/Downvote system with net score calculation.
- [x] **Part 4:** Advanced Search (`/search`) with pagination, covering all 5 required queries (substring, by author, most/least active users, highest ranked).
- [x] **Security:** In-memory Rate Limiting implemented on Login (5 attempts/5min) and Posting/Replying (3-5 posts/1min).
- [x] **Docker:** Fully reproducible environment via `docker-compose`.