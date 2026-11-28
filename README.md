# RoastAmbler

A web app for tracking coffee shops you want to try and ones you have visited.

## Run locally

1. Start Postgres and Mailpit: `docker compose up -d`
2. Copy `.env.example` to `.env.local` and set `BETTER_AUTH_SECRET` to a long random string.
3. Create the tables: `npm run db:migrate`
4. Load the Tacoma shops: `npm run db:seed`
5. Start the app: `npm run dev`

The app is at [http://localhost:3000](http://localhost:3000). Password reset mail shows up in Mailpit at [http://localhost:8025](http://localhost:8025).

Run the unit tests with `npm test`.
