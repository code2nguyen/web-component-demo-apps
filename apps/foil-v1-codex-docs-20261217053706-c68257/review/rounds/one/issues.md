# Acceptance findings

The dedicated server on 4173 used an empty foil_review database. A premature preview while the build was running was retried after build as documented. Keyboard copy passed S1 and S3. Desktop pointer hits were intercepted by the host. The full suite used one fresh seed. S2 mobile passed separately on a fresh seed. E3 direct navigation and E9 assigned text locators were corrected after inspecting the shadow structure. These harness issues are excluded from product failures.

Fresh navigation in Chromium causes an unhandled 404 for /favicon.ico, confirmed by a console listener recording location.url at /login. watchErrors flagged this at the end of E1 through E9 despite state checks succeeding on desktop with the corrected selectors. In one mobile E9 rerun the month picker intercepted an option click after clearing a delayed empty result. Wait for the refresh before isolating the option click on retest.

Axe reported a visible name mismatch on the press selector and low contrast on the disabled evidence checklist. The grid query for cafe missed all 16 Café records. The grid entry navigation and the refresh exceeded the responsiveness limits during the independent test. See score.txt for all measured criteria.
