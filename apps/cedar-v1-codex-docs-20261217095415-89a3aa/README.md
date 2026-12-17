# Cedar tutoring desk

Use Node 24, npm, Docker Compose v2 and Chromium. Run npm ci and npm --prefix web ci from here. Set C2N_CHROMIUM_PATH=/usr/bin/chromium or run npx playwright install chromium. Copy .env.example to .env to change local settings. Run npm run dev for a production build, PostgreSQL 17, MailDev and the app at http://127.0.0.1:4173. The health endpoint is /api/health. Mail opens at http://127.0.0.1:11080. These loopback services and example credentials are for development only.

Sign in with StudyCedar!42 and iris@cedar.test or luca@cedar.test (learners), noor@cedar.test (tutor), ana@cedar.test (administrator). Registration creates a learner. Reset emails stay in MailDev.

Run npm run seed for migrations and 5,000 records. With server stopped, docker compose down -v resets the disposable trial services. Run npm run build then npm run test:e2e for both browser sizes. For performance run npm run seed:perf then npm run test:perf. The server's idempotent seed retains the 100,000 profile. Stop the server before switching to a review copy and reset the trial database.

Use UTC for local scheduling. The default profile includes dated room reservations. The browser suite reserves dates from 2032 to keep concurrent test sessions away from the sample timetable. The production build copies browser assets into dist for the benchmark size measurement. A separate Compose project can be selected using COMPOSE_PROJECT_NAME if the default ports are free.
