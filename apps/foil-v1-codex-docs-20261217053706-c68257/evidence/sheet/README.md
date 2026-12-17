From the app root with both dependency sets installed, run the following from the evidence directory with a local dependency link. For a stand-alone run outside this repo, copy the HTML, mini.js and bench.mjs together, use imports from vite and @playwright/test and copy perf/helpers.js as a local ESM module. The recorded run used that standalone setup with Chromium 156 at /usr/bin/chromium, the exact 1.0.40 package and the supplied performance helper. No SvelteKit server or database was running in this fixture.

```sh
cd evidence/sheet
ln -s ../../web/node_modules node_modules
node_modules/.bin/vite build
C2N_PERF_JSON=repeat.jsonl node bench.mjs
```
