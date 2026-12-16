Round 2: S3 (desktop and 375 touch), S4, E3, E4, E7, E8, E11 pass again on the round-2 copy. Changes: a saved keyboard move is announced by the app's live region; blocks start with the reference and name the cold load. The cyan mark in a block still needs c2n (c2-week-planner, logged). Result: pass.

# Centerpieces

## Week planner (/planner), c2-week-planner — pass

| Interaction | Journey | Evidence | Result |
| --- | --- | --- | --- |
| Door and week in the URL, reload | S3 desktop | notes/S3-desktop.json, screenshots/S3-desktop-*.png | pass |
| Create from an empty slot (opens /bookings/new with door, start and returnTo; returns to the planner) | S3 | notes/S3-desktop.json | pass. The planner supports clicking a 1-hour slot only, not drawing a range. |
| Move by mouse drag to Thursday 08:00, toast naming the window, Undo restores, persists after expiry and reload | S3 | screenshots/S3-desktop-*.png | pass |
| Resize by mouse | S3 | notes/S3-desktop.json | pass |
| Keyboard move (Alt+ArrowDown/Up, 30 min) | S3, E7 | notes/E7.json | pass. The live region announces only the week label, not the move. |
| Touch drag at 375px (one day visible, strip changes the day) | S3 mobile | notes/S3-mobile.json, screenshots/S3-mobile-375-*.png | pass (POST /move 200, +1h) |
| Overlap refused, naming the other booking; block returns | S3, E11 | notes/E11.json, screenshots/E11-desktop-move-conflict.png | pass |
| Cold-only doors refuse frozen on door 9 (form and 422) | S3 | notes/S3-desktop.json | pass |
| Live update from another scheduler | S3 | notes/S3-desktop.json | pass |
| Failed move returns the block and offers Try again; retry applies once | E7 | notes/E7.json, screenshots/E7-desktop-move-failed.png | pass |
| Switching door while door 4 loads never shows door 4's blocks | E3 | notes/E3-desktop.json | pass |
| Booking sheet: Back closes, Forward reopens, reload keeps it | S3, E8 | notes/E8-desktop.json | pass |

Problems:
- Blocks do not carry the cyan cold mark from the design direction.
- Short blocks clip their time text.
- At 375px, while the planner is loading, the column header showed Tue 15 while the strip had Wed 16 selected (screenshots/E6-mobile-375-planner-loading.png).

## Conversation (/messages/:bookingId), c2-chat-message-list + c2-chat-input — pass

| Interaction | Journey | Evidence | Result |
| --- | --- | --- | --- |
| Send with Shift+Enter line break, shown at once, saved with the line break | S4 | notes/S4-desktop.json | pass |
| Unread count rises live for the other side, clears on open | S4, S9, S13 | notes/S4-desktop.json, notes/S9.json | pass |
| 2,400 messages: older pages load on scroll up (41 to 241 rows after five pages) | S4 | notes/S4-desktop.json | pass |
| Place kept while new messages arrive; "New messages: jump to the latest" shown | S4, E4 | notes/E4-desktop.json, screenshots/S4-desktop-scrolled-up-new-message.png | pass (scroll 600 stays 600; draft, caret and focus kept) |
| Failed send (500 or timeout) marked "Not sent", text kept, Retry sends once | S4, E7 | notes/E7.json, screenshots/S4-desktop-send-failed.png | pass |
| Live connection lost notice, recovery and catch-up | S4 | screenshots/S4-desktop-live-lost.png | pass |
| Event lines for confirm and move | S4, S13 | notes/S13.json | pass |
| At 375px, detail-only view with back link; composer reachable | S4 mobile | screenshots/S4-mobile-375-phone-conversation.png | pass |
| Session ended mid-send: sign-in, then back to the conversation with the draft, sent once | E12, S15 | notes/E12.json | pass |
