Round 2: the fresh seed of the clean copy (round2/serve.log, round2/serve-2.log) is 640 carriers, 1,491 bookings, 8,185 messages, 6,158 history entries, 122 charges; states completed 1,015 (68%), confirmed 199 (13%), requested 92 (6%), cancelled 63 (4%), no-show 63 (4%), declined 50 (3%), at-door 6, arrived 3, in line with the declared shares. Persona views as below were re-checked by S8, S11, S13, S14 (Mehmet's empty first run passes again). Result: pass.

# Lived-in data

Seed of the clean copy (review/serve.log line 183): 640 carriers, 1,491 bookings, 8,225 messages, 6,158 history entries, 119 charges.

## Bookings per state against the declared share

| State | Seeded | Share | Declared |
| --- | --- | --- | --- |
| completed | 1,015 | 68.1% | 68% |
| confirmed | 199 | 13.3% | 12% |
| requested | 92 | 6.2% | 6% |
| cancelled | 68 | 4.6% | 5% |
| no-show | 63 | 4.2% | 4% |
| declined | 45 | 3.0% | 3% |
| at-door | 6 | 0.4% | 1% |
| arrived | 3 | 0.2% | 1% |

Every state has records in about its share. The two live gate states are deliberately "today" (three in the yard, four at doors plus one past free time, per `product.history`), which explains the lower share.

## What each persona sees

| Persona | Screens | Evidence | Observation |
| --- | --- | --- | --- |
| Ingrid Vermeulen (heavy scheduler) | overview, planner, bookings, detention, turnaround | screenshots/screens-desktop-overview.png, screens-desktop-planner.png, S7-desktop-table.png, S8-desktop-turnaround-door.png | 22 due today, 3 in the yard, 6 at a door, 3 late; 92 requests waiting; €1,207,755.50 outstanding over 43 charges; door 4 has 16 bookings this week; door 12 is nearly empty; the turnaround spans six months with a 53,280-minute outlier. People appear by name in history (Lieuwe van Dijk, Silke Visser, Zofia Kowalczyk). |
| Kwame Mensah (gate scheduler) | day sheet at 375 | screenshots/S6-mobile-375-today.png, S6-mobile-375-at-door-countdown.png | Trucks due, in the yard and at doors today; four rows already over free time ("318 min over free time"); a truck more than an hour overdue for the no-show path. |
| Zofia Kowalczyk (carrier, busy) | bookings, messages, detention | screenshots/S4-desktop-zofia-list.png, S7-desktop-zofia.png | Full grid and message list. Conversations are ordered by activity, one with 2,400 messages. Detention shows only her company. |
| Luuk de Graaf (carrier) | overview, inbox | screenshots/S8-desktop-luuk-overview.png, S12-desktop-luuk-inbox.png | Next bookings and waiting requests for De Graaf Koeltransport B.V. only; near-duplicate companies are kept apart. |
| Mehmet Yıldız (new carrier) | overview, bookings, messages, detention, notifications | screenshots/S14-desktop-empty-overview.png, S14-mobile-375-empty-bookings.png | No records. Every screen explains what will appear and offers "Request a booking"; after the first request the guidance disappears (notes/S14-desktop.json). |

Timestamps span about six months back and up to a year ahead (trait records 14 months ahead and two years back). Relations and totals agree: overview counts equal the day sheet (notes/S8-desktop.json); detention row totals equal the cells and the grand total equals the charges (notes/S7.json).

No filler text: no lorem ipsum, numbered placeholders or role names posing as people.

One seed slip: "New Year stock return, 8 pallets" has 2 pallets in its record (BK-369699).

Result: pass.
