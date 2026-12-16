# Engineering report — TODO: trial title

## Product and architecture

TODO: State the product, users, feature scope, frontend, backend, database, data volume and why those choices fit the frozen case.

## User experience

TODO: For every screen and declared UI pattern, state the c2n components and libraries used, keyboard, touch and 375px behaviour, loading, empty and error states, and screenshots. Give the UI/backend code split (codeSize.uiShare) and explain any deviation from about 80/20. List c2n gaps met in complex UI.

## Visual design and screens

TODO: Link SCREENS.md. For each part of the frozen design direction (brand, colors, typography, density, shape, voice, principles), give the c2n theme tokens or documented options that express it and the file that sets them. List every part c2n could not express (missing token, part or variant) with the component, what was tried and the workaround, and add the important ones to the proposals. List each routed screen with its URL and how it is reached. Give the design detector result from ai.metrics.designDetector and, for each finding, the fix or the reason it stands. State the Product Owner's visual-design scores and what changed after a low score.

## Component selection

TODO: Map user tasks to the specialized controls used and the workflows that exercise them. For each fallback, identify the candidate component, the concrete limitation in the pinned version, the source location and the alternative used.

## Libraries and custom code

TODO: List the main open-source libraries per concern with version, license and why each was chosen. List every custom implementation with its reason and the libraries considered. Give hand-written app and test line counts from ai.json metrics.

## Local services and production baseline

TODO: List each supporting service, its local substitute and how it starts. Confirm every realApp baseline item with a file or command as evidence, and give the clean-checkout steps that start the app.

## Authentication and security

TODO: Describe sign-in methods, session handling, password hashing, CSRF protection, how roles are enforced on the server, how seed accounts are created, and the integration tests that prove 401 and 403 responses. Note any c2n gap met in auth screens.

## Test strategy and evidence

TODO: List every requirement and its scenarios with first-attempt and final result, the workflow tests that cover each scenario (from checks.*.e2e.scenarios), exact commands, observed outcome, viewport and accessibility checks. Justify any unit test. Link evidence files.

## A product in use

TODO: For each persona, give the seed account and what they see when signed in. Say how the seed produces the declared history, state shares and domain vocabulary (library, fixed seed, hand-written word lists) and give the actual counts per state. For each lifecycle scenario, name the workflow test and how each hand-over reaches the next person. Describe the first run and each system page with a screenshot, and name any c2n component that made an empty, forbidden or unavailable state hard to design.

## Messy data and edge cases

TODO: For each data trait, say how the seed produces it (library, fixed seed, hand-picked records) and how each screen and c2n component handled it, with screenshots. For each edge case E1, E2…, give the workflow test, how the race or failure was reproduced with chaos.js, the fix (cancellation, URL state, idempotent writes, preserved input) and any remaining problem. Name every c2n component that overflowed, truncated without a way to read the full text, or misbehaved with long, unicode, RTL or empty values.

## Performance and bundle

TODO: State the dataset size, CPU throttling, hardware and browser. For each interaction P1, P2… give the budget, measured p50/p95, input-to-paint, longest frame, input delay while loading, layout shift after the result, forced layout, animated properties and mobile result from ai.metrics.performance, the techniques used (virtualization, server-side filtering, memoization, code splitting) and the cause of any miss, naming the c2n component involved. Add gzip bundle sizes and the c2n version.

## c2n usage and AI experience

TODO: List components used, how each was discovered, actual APIs, incorrect guesses, documentation lookups, MCP/skill usefulness, missing capabilities and workarounds.

<!-- c2n-tooling:start -->
## Skill and MCP improvements

TODO: Complete ai.json.toolingReview.skill and ai.json.toolingReview.mcp with usage, priority, finding, evidence, proposal and verification. Run trial.mjs summary to populate this section.
<!-- c2n-tooling:end -->

## Product Owner review

TODO: Give each review round's verdict from review.json (independent or self-review), the failed criteria and evidence, the fixes made, and the gap between developer-test and Product Owner acceptance results.

## Proposed c2n improvements

TODO: Prioritize proposals. Give reproduction steps, evidence, impact, suggested fix and a verification method for each.

## Proposed new c2n components

TODO: Start from `ai.json.repeatedPatterns` (or `node tools/trial.mjs patterns <trial-id>`), which lists c2n compositions and wrapper components this app repeated. For each pattern worth a component, describe the proposed `c2-*` element: the problem it solves, where the app repeated it (files and lines), the c2n components and libraries it would replace, why composing existing components is not enough (repeated state handling, keyboard and focus logic, responsive behaviour, accessibility wiring), a sketch of its API (properties, events, slots, parts), the markup it would reduce, and how it behaves with messy data and at 375px. Record each in `ai.json.componentProposals`. If nothing repeated, or a repeat does not justify a component, say why (also in `componentProposalsNote`).

## Improvements to the agent workflow

TODO: Explain prompt quality, technical decisions, correction cycles, collaboration, wasted work and how a later trial could improve.
