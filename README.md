# Thinnai Heritage Hotels: website, booking API and admin dashboard

## Setup (Windows PowerShell, Node.js 22+)
1. Start MongoDB: `docker compose up -d` (Docker Desktop), or install MongoDB Community Server.
2. Configure the API:

       cd backend
       npm install
       Copy-Item .env.example .env
       npm run hash-password

   In `.env`, paste the hash line, set `ADMIN_EMAIL`, and set `JWT_SECRET` (command is in the file).
3. `npm run dev`
4. In a second terminal: `cd frontend`, `npm install`, `npm run dev`

Website: http://localhost:5173  Admin: http://localhost:5173/admin

## Email alerts
Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `OWNER_EMAIL`, then restart the API.
For Gmail, turn on 2-Step Verification and create an App Password. Each enquiry's details view shows `sent`, `failed` or `disabled`.
Failed emails are not retried; the enquiry is still saved.

## Database and migrations
- MongoDB (default): indexes are created when the API starts; no migration step.
- PostgreSQL: set `DB_DRIVER=postgres` and `DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/thinnai`, create the database, then `npm run migrate`.

A second enquiry with the same email, room and dates is refused unless the first is Rejected.

## Testing
`cd backend; npm test` uses a throwaway in-memory store.
To test a real database, set `$env:TEST_DATABASE_URL` (migrated first) or `$env:TEST_MONGO_URL` to a **test** database, then `npm test`.

Manual check: submit an enquiry, sign in at `/admin`, find it, change its status, refresh.

## Notes for deployment
- The web server must serve `index.html` for `/admin` and proxy `/api` to the backend.
- With `NODE_ENV=production` the login cookie requires HTTPS.
- Supply all `.env` values from a secrets store; never commit `.env`.
