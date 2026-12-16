# Bayline — screens

Trial: `dock-booking-v1-claude-docs-20261216043038-00d216`. Every screen of the app with the seeded data, captured by `e2e/screens.spec.js` during the final check. See [SUMMARY.md](SUMMARY.md) and [REPORT.md](REPORT.md).

## sign-in

Email and password sign-in with clear errors, the product wordmark and a return to the page that was asked for Route: `/sign-in`.

| Desktop | 375px |
| --- | --- |
| ![sign-in on desktop](screenshots/sign-in-desktop.png) | ![sign-in at 375px](screenshots/sign-in-mobile-375.png) |

## overview

Home after sign-in. Schedulers see the site right now: trucks due, in the yard, at a door and late, the status of each of the twelve doors, requests waiting for an answer and detention outstanding. Carriers see their own upcoming bookings, requests still waiting and unread conversations Route: `/overview`.

| Desktop | 375px |
| --- | --- |
| ![overview on desktop](screenshots/overview-desktop.png) | ![overview at 375px](screenshots/overview-mobile-375.png) |

## planner

Scheduler workspace: one week of bookings on one door as time blocks that are created, moved and resized directly; the door and the week are in the URL Route: `/planner`.

| Desktop | 375px |
| --- | --- |
| ![planner on desktop](screenshots/planner-desktop.png) | ![planner at 375px](screenshots/planner-mobile-375.png) |

## booking-sheet

Side sheet opened from a planner block with the booking summary, quick actions and a link to the full booking Opens within planner.

| Desktop | 375px |
| --- | --- |
| ![booking-sheet on desktop](screenshots/booking-sheet-desktop.png) | ![booking-sheet at 375px](screenshots/booking-sheet-mobile-375.png) |

## day-sheet

Gate and dock crew screen for one day, used on a phone: pick the day, see arrivals by stage, check a truck in by its reference and move it through the gate with one tap Route: `/day/:date`.

| Desktop | 375px |
| --- | --- |
| ![day-sheet on desktop](screenshots/day-sheet-desktop.png) | ![day-sheet at 375px](screenshots/day-sheet-mobile-375.png) |

## bookings

Data grid of all bookings (carriers: their own) with server search, filters, sorting, paging and column choice held in the URL Route: `/bookings`.

| Desktop | 375px |
| --- | --- |
| ![bookings on desktop](screenshots/bookings-desktop.png) | ![bookings at 375px](screenshots/bookings-mobile-375.png) |

## booking-new

Form to request or create a booking Route: `/bookings/new`.

| Desktop | 375px |
| --- | --- |
| ![booking-new on desktop](screenshots/booking-new-desktop.png) | ![booking-new at 375px](screenshots/booking-new-mobile-375.png) |

## booking-detail

One booking: facts, status and next actions, load attributes, the dock crew checklist and the history of changes Route: `/bookings/:id`.

| Desktop | 375px |
| --- | --- |
| ![booking-detail on desktop](screenshots/booking-detail-desktop.png) | ![booking-detail at 375px](screenshots/booking-detail-mobile-375.png) |

## decline-dialog

Dialog in which a scheduler declines a request and must give the carrier a reason Opens within booking-detail.

| Desktop | 375px |
| --- | --- |
| ![decline-dialog on desktop](screenshots/decline-dialog-desktop.png) | ![decline-dialog at 375px](screenshots/decline-dialog-mobile-375.png) |

## booking-edit

The booking form filled with an existing booking for changes Route: `/bookings/:id/edit`.

| Desktop | 375px |
| --- | --- |
| ![booking-edit on desktop](screenshots/booking-edit-desktop.png) | ![booking-edit at 375px](screenshots/booking-edit-mobile-375.png) |

## messages

List of booking conversations with the last message, time and unread count, newest activity first Route: `/messages`.

| Desktop | 375px |
| --- | --- |
| ![messages on desktop](screenshots/messages-desktop.png) | ![messages at 375px](screenshots/messages-mobile-375.png) |

## conversation

The conversation about one booking between the carrier dispatchers and the dock schedulers, live, with the booking summarized at the top Route: `/messages/:bookingId`.

| Desktop | 375px |
| --- | --- |
| ![conversation on desktop](screenshots/conversation-desktop.png) | ![conversation at 375px](screenshots/conversation-mobile-375.png) |

## detention

Outstanding detention charges per carrier by age, with totals; carriers see their own company only Route: `/detention`.

| Desktop | 375px |
| --- | --- |
| ![detention on desktop](screenshots/detention-desktop.png) | ![detention at 375px](screenshots/detention-mobile-375.png) |

## charges-sheet

Side sheet listing the individual charges behind one carrier and age bucket, where a scheduler marks charges settled Opens within detention.

| Desktop | 375px |
| --- | --- |
| ![charges-sheet on desktop](screenshots/charges-sheet-desktop.png) | ![charges-sheet at 375px](screenshots/charges-sheet-mobile-375.png) |

## turnaround

Scheduler analysis of how long trucks spend on site: the spread of turnaround times per door, carrier or weekday for a period, and punctuality Route: `/turnaround`.

| Desktop | 375px |
| --- | --- |
| ![turnaround on desktop](screenshots/turnaround-desktop.png) | ![turnaround at 375px](screenshots/turnaround-mobile-375.png) |

## notifications

Inbox of what happened to the user's bookings, with unread state; each entry opens its booking or conversation Route: `/notifications`.

| Desktop | 375px |
| --- | --- |
| ![notifications on desktop](screenshots/notifications-desktop.png) | ![notifications at 375px](screenshots/notifications-mobile-375.png) |

## settings

Regional format, clock, color scheme and which emails to receive; applied immediately and kept Route: `/settings`.

| Desktop | 375px |
| --- | --- |
| ![settings on desktop](screenshots/settings-desktop.png) | ![settings at 375px](screenshots/settings-mobile-375.png) |

## account

Profile, password change and active sessions with revoke Route: `/account`.

| Desktop | 375px |
| --- | --- |
| ![account on desktop](screenshots/account-desktop.png) | ![account at 375px](screenshots/account-mobile-375.png) |
