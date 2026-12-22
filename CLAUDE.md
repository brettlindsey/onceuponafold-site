# onceuponafold.com

The website for the Once Upon a Fold app (GitHub Pages: pushing to `main` publishes it).
The app lives in `brettlindsey/onceuponafold-app`.

- The site shows only what parents get from the App Store today, plus the "Coming soon" shelf of
  books being made (filled only by `automation/coming_soon.py`). It updates itself: read
  `automation/README.md` before any change, and run `python3 automation/check_site.py <facts>`
  before every push to `main`. `_config.yml` keeps `automation/` and this file off the public site.
- The look is "The pop-up book" (Brett's pick of 8, Dec 22 2026): `assets/site.css`, and `assets/site.js` for the
  book that unfolds as you scroll. Nothing may be cut off by a screen edge at any size.
- Speak to parents, never to children. No ads, tracking or new outside scripts without Brett's OK.
