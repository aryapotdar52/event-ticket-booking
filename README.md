# Event Ticket Booking System

A full-stack app to browse events, book tickets and cancel bookings. Admins can add, update and delete events, and add seats.

**Tech:** Node.js, TypeScript, Express, SQLite, JWT, React, Tailwind CSS, Vitest

## Setup
Needs Node.js 22.12 or newer.

### Backend
1. `cd backend`
2. `npm install`
3. Create a `.env` file containing `JWT_SECRET=your-long-secret`
4. Create an admin: `npx tsx src/make-admin.ts admin@example.com your-password`
5. `npm run dev` (runs on http://localhost:3000)

### Frontend
In a second terminal:
1. `cd frontend`
2. `npm install`
3. `npm run dev`, then open the address shown

## Tests
Run `npm test` inside `backend`. Results are in [test-report.txt](test-report.txt).
The frontend was checked by hand and has no automated tests.

## Screenshots
![Login](screenshots/login.png)
![Events](screenshots/events.png)
![Manage events](screenshots/manage.png)
![My bookings](screenshots/bookings.png)

## My AI Usage
**Tools:** Claude

**How I used it:** Claude planned the steps, wrote most of the code and tests, and helped me fix setup and terminal errors. I created the files, ran the tests, tried the app in the browser and committed the work.

**Reflection:** AI helped me build much faster and learn the test-first cycle. I need to read and understand the code it gives me, not only paste it.