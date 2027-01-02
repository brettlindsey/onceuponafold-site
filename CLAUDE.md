# onceuponstorybooks.com

The website for the Once Upon: Story Books app (GitHub Pages: pushing to `main` publishes it).
The app lives in `brettlindsey/onceuponstorybooks-app`.

The site moved here from onceuponafold.com on Jan 1 2027. The old address is its own tiny GitHub Pages
repo, `brettlindsey/onceuponafold-redirect`, which sends every old link here. Both domains are at
Namecheap. The visit counter keeps its old Abacus name so the total carries on. Never write
the app's old name on the site or in new files (Brett, Jan 2 2027).

- The site shows only what parents get from the App Store today (exception, Brett, Jan 2 2027: it shows 2.0 before 2.0 is approved; see `automation/live.json`), plus the "Coming soon" shelf of
  books being made (filled only by `automation/coming_soon.py`). It updates itself: read
  `automation/README.md` before any change, and run `python3 automation/check_site.py <facts>`
  before every push to `main`. `_config.yml` keeps `automation/` and this file off the public site.
- The look is "From morning to night", made for 2.0: the app's own paper scenes as films and pictures, and light code
  that answers the visitor (`assets/site.css`, `assets/site.js`). Colors, fonts and logo come from the brand kit.
  Nothing may be cut off by a screen edge at any size.
- Where the pictures and films come from: `docs/reports/website-2027-01-02/src/README.md` in the app repo.
- Only Apple's product pictures or plain screens, never a drawn iPhone or iPad. In “big screen” they are Apple's own bezels
  (Brett agreed to Apple's licenses, Jan 2 2027): no shadow, tilt, crop, motion, and nothing over them. Made by `src/devices.py`. Apple's App Store badge once on a page.
- The company is WOCKA WOCKA LLC (Brett, Jan 2 2027): only in the © line of every page and one line on the privacy page. Everywhere else parents see “Once Upon: Story Books”.
- Speak to parents, never to children. No ads, tracking or new outside scripts without Brett's OK.
