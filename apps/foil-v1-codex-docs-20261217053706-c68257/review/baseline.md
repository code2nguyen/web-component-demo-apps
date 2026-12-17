# baseline

Inspected the clean copy. Knex and pg are used by web/src/lib/server/db.js. Versioned migrations and seed ran against a dedicated PostgreSQL database twice. README describes standalone commands and Compose. .env.example declares connection and session settings. web/src/routes/api/[action]/+server.js uses Zod, bcryptjs, jose, Pino, rate-limiter-flexible and SvelteKit cookies, requests and errors. web/src/hooks.server.js applies headers, verified in health.txt. The 401/403 checks are in S3. No extra services. The anti-CSRF origin check supplements same-site cookies.

Round 4 ran the full migration history on the fresh database, including web/migrations/003_queue.js. The queue endpoint now fetches counts and page rows concurrently with Knex, preserving its owner filter. The seed state distribution matched all declared shares.
