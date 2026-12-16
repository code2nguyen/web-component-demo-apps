Round 3: walked again after the Frame/app.css changes. No major issue. New minor finding: at 375px the bookings grid clips the cold-load chip ("Frozer", "Chille") and the door text after a date with a year ("Wed, 1 Mar 2028 No do") without an ellipsis (review/round3/r3-375-bookings-cold.png, round3/r3-375-bookings-standard-seed.png); this fails data-variance, not this check (minor for the heuristics: the row still opens the booking). Result: pass.

# UX heuristics (round 2)

Every screen walked again against feedback, consistency, error prevention and recovery, recognition over recall, efficiency and focus. Round 1: review/rounds/round-1-files/ux-heuristics.md.

| Screen | Issues in round 2 | Severity |
| --- | --- | --- |
| sign-in | Enter in the password field does not sign in; Tab twice to the button (c2-text-field / c2-password-field do not submit their form, reproduced in round2/c2n-repro/submit.html). | minor (c2n) |
| overview | none | — |
| planner | Keyboard moves are announced now. Status tints are soft; the legend is hidden at 375. | minor |
| day-sheet | none | — |
| bookings | Paging works from the pager (desktop numbered, 375 Previous/Next). Dates in other years have no year, so oldest-first starts "Mon 16 Dec" (2024) before "Thu 1 Jan" (2026) and a mistyped 2028 booking reads "Wed 16 Feb" (round2/bookings-oldest-first.png). | minor (data-variance) |
| booking-new / edit | Native date-time control in US 12-hour format (c2n). | minor (c2n) |
| booking-detail | Far-future booking shows no year; "Mark arrived" is the primary action on a booking 14 months away (round2/future-booking-detail.png). | minor |
| messages / conversation | none | — |
| detention | Buckets now match the case and open sorted by total. | — |
| turnaround | Outlier dots at 0 min half outside the plot. | cosmetic |
| notifications | none | — |
| settings | One scheme control. | — |
| account | none | — |

No major issue. Result: pass.
