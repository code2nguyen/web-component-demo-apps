# UX heuristics

A heuristic review of every screen against feedback, consistency, error prevention and recovery, recognition over recall, efficiency, and focus management. Evidence comes from the acceptance journeys (notes/*.json, screenshots/*).

| Screen | Feedback | Consistency | Prevention and recovery | Recognition | Efficiency | Focus | Issues |
| --- | --- | --- | --- | --- | --- | --- | --- |
| sign-in | good | good | rate limit explains the wait | good | good | good | none |
| overview | good | good | n/a | figures link to lists | good | good | carrier overview cuts names |
| planner | toasts with Undo and Try again | good | conflicts refused with a reason | block text clipped | drag, resize, keyboard | sheet takes focus | keyboard move not announced; status not visible at a glance |
| day-sheet | instant stage change | good | no-show asks first; double tap writes once | big times | one tap per stage | typed ref focuses the row | none |
| bookings | skeleton, counts | chips mirror filters | error state with retry | search hint lists fields | **paging broken** | search keeps focus through refresh | **major: you cannot reach page 2 from the pager**; 375 layout squeezed |
| booking-new / edit | summary and inline errors | good | duplicate attribute, ranges, stale edit kept | good | type-ahead | summary links focus fields | 12-hour US native date control |
| booking-detail | progress, toasts | good | complete with open items asks | history with old to new values | copy buttons | dialogs take focus | "1 changes" |
| messages / conversation | Sending, Not sent, Retry | good | draft restored after session end | new-messages jump | Enter to send | composer keeps focus | none |
| detention | totals update | good | undo for settle, failure returns rows | cell opens its charges | bulk settle | sheet focus | buckets labelled differently from the case |
| turnaround | good | good | empty period offers next steps | toggletip | groups link to bookings | good | "+ -4 mins" |
| notifications | live count | good | n/a | entries open their target | mark all read | good | bodies cut at 375 |
| settings | preview before save | duplicated scheme control | leave guard | examples shown | good | good | duplicate control |
| account | good | good | revoke confirm, wrong current password refused | Last seen | good | good | none |

## Major issue

- Bookings pagination: the footer says "page 1 of 60" while the pager offers no next page (S2, E2). For a grid of 1,500 to 6,000 bookings this blocks browsing except through search or by editing the URL.

Result: fail (major issue on the bookings grid).

- Minor (added after the keyboard run): Enter in the sign-in password field does not submit the form; you have to Tab past the show-password toggle to the Sign in button (review/screenshots/keyboard-desktop-enter-in-password-did-not-submit.png).
