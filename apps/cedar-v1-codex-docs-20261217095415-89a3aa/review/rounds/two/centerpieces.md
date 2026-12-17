# Workspace review

The complete S4 checks in lifecycle2.txt ran at both widths using distinct requests and dates. The first run used an incorrect keyboard locator and an intermediate rerun hit a screenshot timeout. The final probes focused the actual list items and waited for their updates.

|Workspace|Interactions and persistence|Desktop|375px|
|---|---|---|---|
|Scheduler|Save an available booking, drag in time and move to Birch with Alt and Down. Reload the schedule and verify Birch. A second request in the same slot gets HTTP 409.|[Moved](screenshots/S4-desktop-moved.png)|[Moved](screenshots/S4-mobile-375-moved.png)|
|Board|Drag the new request to Booked and undo. Use Space, Right and Space twice, reload in Teaching and then move to Complete. The saved activity lists the changes.|[History](screenshots/S4-desktop-history.png)|[History](screenshots/S4-mobile-375-history.png)|
|Lesson editor|Enter bold notes from the keyboard. A second save against the old revision exposes the conflict and preserves both the latest notes and the new draft. Reload verifies the first save.|[Conflict](screenshots/E11-desktop-conflict.png)|[Conflict](screenshots/E11-mobile-375-conflict.png)|

The mobile browser used a touch-capable profile. Pointer drag and keyboard actions were exercised through Playwright. A physical phone was not used.
