# Seedbank

A single-device seed library inventory. Search or combine filters to see matching packet totals, use Add variety to register stock, and choose Adjust to receive or withdraw packets. Low and empty varieties need restocking.

Use Node 22.12+ and npm in this directory.

```sh
npm ci
npm run dev
```

The Vite app starts with 48 varieties. Changes stay in this browser profile under the localStorage key `seedbank-v1`. Use a fresh profile for sample data. There is no remote backup or synchronization.

## Verification

Set CHROMIUM to a local Chromium executable if it differs from /usr/bin/chromium. Tests use disposable browser contexts and a temporary Vite preview.

```sh
npm run build
npm test
npm run measure
```

See [the frozen brief](PROMPT.md), [results](SUMMARY.md) and [engineering notes](REPORT.md).
