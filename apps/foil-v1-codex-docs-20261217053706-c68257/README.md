# Foil print holds

Use Node 24, npm, Docker with Compose v2 and Chromium. Run commands here, from the trial directory. PostgreSQL 17 runs under Compose on loopback port 55472. Leave DATABASE_URL unset for this disposable instance. Override it only with an empty dedicated PostgreSQL database. The explicit seed commands replace all Foil records and sessions. Export environment overrides from .env.example in the shell. Use a unique SESSION_SECRET outside local development.

```sh
npm ci
npm ci --prefix web
export C2N_CHROMIUM_PATH=/usr/bin/chromium
npm run seed
npm run build
npm run serve:e2e
```

Open http://127.0.0.1:4173/login and check /health for database readiness. For development, npm run dev starts PostgreSQL and SvelteKit at the printed URL. Both servers migrate and populate an empty store automatically. Stop the server before switching commands. Use npm run seed for a clean 200-hold profile and docker compose down -v to discard the local cluster.

The development password for all three accounts is **Stockroom27!**. Noor Park (noor@foil.test) operates the presses, Jo Wells (jo@foil.test) reviews and decides, Ana Dias (ana@foil.test) starts empty. Open Holds, choose New hold, pick Humber 01, set month, sheets and defects, then create. Draw or add a box, label it and save. Follow links in Inbox to review and release. The Menu opens navigation and plant branches. Trace shows the local simulated press feed.

Run npm run seed then npm run build and npm run test:e2e. Playwright starts the preview itself. Set C2N_E2E_WORKERS=3 on small machines. With no system Chromium, omit C2N_CHROMIUM_PATH and use npx playwright install chromium instead. For performance run npm run seed:perf then npm run serve:e2e and run node tools/trial.mjs perf foil-v1-codex-docs-20261217053706-c68257 in a second terminal at the repository root with the same browser environment. The server preserves an existing 5,000-row profile.

See [summary](SUMMARY.md), [screens](SCREENS.md) and [report](REPORT.md).

PostgreSQL must include the standard unaccent extension. The migration user needs permission to install it in the disposable database. Use the bundled Compose service for a preconfigured environment.
