# Route checks

Direct navigation, reload, browser back and forward in routes.spec.js. Login is the public entry. All signed-in destinations appear in the administrator navigation. The drawer uses the id query parameter, see E8.

- /login — [desktop](screenshots/routes-desktop-login.png) · [mobile-375](screenshots/routes-mobile-375-login.png)
- /home — [desktop](screenshots/routes-desktop-home.png) · [mobile-375](screenshots/routes-mobile-375-home.png)
- /requests — [desktop](screenshots/routes-desktop-requests.png) · [mobile-375](screenshots/routes-mobile-375-requests.png)
- /new — [desktop](screenshots/routes-desktop-new.png) · [mobile-375](screenshots/routes-mobile-375-new.png)
- /board — [desktop](screenshots/routes-desktop-board.png) · [mobile-375](screenshots/routes-mobile-375-board.png)
- /notes — [desktop](screenshots/routes-desktop-notes.png) · [mobile-375](screenshots/routes-mobile-375-notes.png)
- /schedule — [desktop](screenshots/routes-desktop-schedule.png) · [mobile-375](screenshots/routes-mobile-375-schedule.png)
- /activity — [desktop](screenshots/routes-desktop-activity.png) · [mobile-375](screenshots/routes-mobile-375-activity.png)
- /inbox — [desktop](screenshots/routes-desktop-inbox.png) · [mobile-375](screenshots/routes-mobile-375-inbox.png)
- /settings — [desktop](screenshots/routes-desktop-settings.png) · [mobile-375](screenshots/routes-mobile-375-settings.png)
- /admin — [desktop](screenshots/routes-desktop-admin.png) · [mobile-375](screenshots/routes-mobile-375-admin.png)
- /help — [desktop](screenshots/routes-desktop-help.png) · [mobile-375](screenshots/routes-mobile-375-help.png)

## Round two

The route check ran on the 5,000-record profile. An interrupted desktop back/forward navigation in the first sweep was rechecked with a pause between history events. See routes2.txt, blind2.txt, and views.jsonl. Additional settled captures of /home, /activity?id=-20, /schedule?id=-10 and /board after the large seed replace early loading states. These later images also expose the accessibility issue inside the populated scheduler. See feedback2.txt.
