# Seedbank — trial summary

- Trial: `seedbank-v1-codex-docs-20261212153613-58b57f`
- Complexity: medium
- Agent / model: codex / gpt-6
- Condition: docs; c2n 1.0.36
- Product Owner verdict: accepted (independent)
- First-attempt success: 5/6
- Final success: 6/6
- Correction cycles: 1

## Product and scope

A volunteer at a garden kiosk needs to find seed varieties, record packet donations and withdrawals, and see which varieties need replenishing before the next swap.

## Requirements

| ID | First attempt | Final | Evidence |
| --- | --- | --- | --- |
| R1 | pass | pass | evidence/final-test.txt S1 inventory and bands |
| R2 | pass | pass | evidence/final-test.txt S3 filters and reset |
| R3 | pass | pass | evidence/final-test.txt S2 registration |
| R4 | pass | pass | evidence/final-test.txt S4 packet movements |
| R5 | pass | pass | evidence/final-test.txt S1/S3/S4 matching totals |
| R6 | fail | pass | evidence/final-test.txt S5 mobile keyboard and persistence |

## Performance

- JavaScript bundle, gzip: 41277 bytes
- CSS bundle, gzip: 30836 bytes
- Interaction p95: 33.5 ms (target 200 ms)
- Initial load p95: 216.5 ms (target 2000 ms)

## c2n recommendations

- **P2:** Document initial keyboard highlight and selection in a preselected c2-select. (evidence/first-browser.txt S5, browser.js and evidence/final-test.txt S5)

## Agent workflow improvements

- Run browser and Node unit tests independently so an ESM import error cannot suppress browser evidence.

See [REPORT.md](REPORT.md) for reproduction steps, impact and verification methods.
