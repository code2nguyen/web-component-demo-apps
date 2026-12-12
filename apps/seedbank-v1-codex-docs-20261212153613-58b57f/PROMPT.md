# Frozen developer prompt: Seedbank

Original request: Start c2n-benchmark medium

Build an independent medium application that uses @c2n/components. Keep this product specification fixed for the trial. Explain architecture decisions in the report.

## Product

Domain: Community garden seed library

A volunteer at a garden kiosk needs to find seed varieties, record packet donations and withdrawals, and see which varieties need replenishing before the next swap.

## Architecture

Frontend: Vite browser application with localStorage. Backend: none. Database: none. Rationale: One volunteer uses one browser profile on the kiosk. The small inventory fits in local storage and requires no shared server or synchronization.

## Users and scale

Roles: seed librarian. Expected users: 1. Concurrent users: 1. Seed records: 48. Expected growth per month: 4.

## Constraints

- Use @c2n/components for visible interactive controls
- Support keyboard operation
- Keep inventory in the current browser across reloads

## Requirements

- R1 (must): List 48 distinct named varieties on first visit across Vegetables, Herbs and Flowers. Show category, packet count and stock status per variety. Empty means 0, Low means 1 to 5, Stocked means 6 or more. Seed all three statuses.
- R2 (must): Combine case-insensitive name substring search with category and stock status filters. Explain empty results and offer a way to clear all criteria.
- R3 (must): Register a variety with trimmed unique name, category and initial packet count. Reject blank names, case-insensitive duplicates and counts outside the integers 0 through 999 with visible feedback.
- R4 (must): Receive or withdraw a positive whole number of packets per variety. Reject invalid quantities and balances outside 0 through 999 with feedback. Immediately refresh count and status on success.
- R5 (must): Show matching variety count, total packets and number needing replenishment (Empty plus Low) for the current results. Recompute after changes.
- R6 (must): Persist registrations and stock changes across reload. Support finding, registering and adjusting varieties by keyboard and at 375px width without horizontal page scrolling.

## Acceptance scenarios

### S1 — R1, R5
1. Open a clean browser profile.
2. Compare the inventory rows with their status bands and sum the counts.
Expected: 48 unique names span all categories and statuses. Each row has the correct status and all three totals match the rows.

### S2 — R3
1. Try a whitespace name and counts -1, 1.5 and 1000 separately with otherwise valid fields.
2. Register '  Aurora Mint  ' under Herbs with 5 packets.
3. Try registering 'aurora mint' again.
Expected: Each invalid entry shows feedback and adds nothing. Exactly one Aurora Mint appears, trimmed, under Herbs with 5 packets and Low status.

### S3 — R2, R5
1. After S2 search for 'RORA mI', select Herbs and Low.
2. Change category to Flowers.
3. Clear all criteria.
Expected: Only Aurora Mint matches initially with totals 1, 5, 1. Flowers yields an explained empty state and zero totals. Clearing restores all 49 varieties.

### S4 — R4, R5
1. With only a name search for Aurora Mint after S3, try withdrawing 6 and receiving 0, 1.5, -1 and 995 separately.
2. Receive 1 packet.
3. Withdraw 6 packets.
Expected: Invalid adjustments give feedback and keep 5 packets. Receiving changes the row to Stocked with totals 1, 6, 0. Withdrawal changes it to Empty with totals 1, 0, 1.

### S5 — R6
1. At 375px width in a clean profile use keyboard alone to register Aurora Mint with 5 packets under Herbs.
2. Find it by name, withdraw 2 packets and reload.
3. Find it again.
Expected: Focus is visible and actions are reachable without page overflow. The single saved Herbs entry has 3 packets and Low status.

## Performance targets

Interaction p95: 200 ms. Initial load p95: 2000 ms. Dataset: 48 records.

## Validation

Test kinds: unit, browser, accessibility, build. Check boundary values and totals, exercise S1 to S5 in a browser and measure production initial inventory render and name search through updated results over at least 20 samples each. Reserve Aurora Mint for tests.

Run and record first-attempt and final checks separately. Report unmet criteria and evidence honestly.
