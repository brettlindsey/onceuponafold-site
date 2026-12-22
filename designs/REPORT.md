# Once Upon a Fold · Website · 8 options

Asked for by Brett on Dec 22, 2026: a top-level redesign of onceuponafold.com, eight options, an animated homepage about the books, plus the pages the App Store needs. Made overnight, unattended.

Nothing here is on the live site. `designs/` is left out of the published site by `_config.yml`, and this branch must not be merged as it is: the pick replaces the pages at the root.

## The eight

| | Idea | Best at | Trade-off |
|---|---|---|---|
| **1. The pop-up book** (recommended) | A real book on a picnic cloth. Scrolling turns its pages and each scene stands up. | Shows what the app is in one second | Quieter than 2 and 5 |
| 2. The beanstalk | Jack climbs past the clouds to the shelf of books | Fills a phone screen beautifully | The books come later |
| 3. Run, run | The Gingerbread Man runs through the stories, sideways | Energy | Least like a book |
| 4. Ten stars | A bedtime sky, one star lights per book | Parents thinking about bedtime | Calm, less play |
| 5. Huff and puff | Hold the button and the wolf blows the headline away; knock on the bears' door; pile up the mattresses | Playing with it | Loudest |
| 6. Unfold | White space and one page that unfolds, like a product launch | Looking premium | Least story-like |
| 7. The bookshop | Walk into a shop where covers open | Browsing the books | Oldest-fashioned |
| 8. It draws itself | A pencil sketches the scene, it colors in, then it pops up | A surprising opening | First seconds are gray, heaviest page |

Every option has a homepage, a Privacy page and a Support page (the two pages App Store Connect links to). The Privacy and Support words are the live site's, unchanged.

## Why 1

A stranger understands "pop-up books" before reading a word, because the page is one. It also uses the app's real scenes. Option 5's door and mattress toys could be added to it.

## How they were checked

- The live site's own fact check (`designs/tools/check.py`, which runs `automation/check_site.py`): all eight pass against app 1.0.7 (10 books, $4.99, The Three Little Pigs free).
- Opened in Chromium at 320, 390, 820, 844 (sideways phone), 1024, 1280 and 1366 wide: no script errors, no missing files, no sideways scrolling.
- With "reduce motion" on, and with JavaScript off: all words, books and the App Store badge still show.
- One independent review; its findings on small screens, contrast and wording were fixed.
- **Not checked:** Safari, a real iPhone, or how the sounds sound. No Apple device or Safari was available here.

## Choices made without asking

- Apple's marketing rules: one unmodified App Store badge in each layout, and no drawn iPhones or iPads.
- All pictures and sounds come from the app and the live site. No credits were spent.
- No new outside services: Google Fonts only, as today. The visit counter is left out of the drafts so previews don't count as visits.
- Sounds play only after a tap.

## Waiting for Brett

1. Which design to finish (or a mix).
2. The live Privacy page mentions "Star posters", which the app no longer has, and says "no analytics" while the site has a visit counter. The wording needs his OK to change.
3. The live site draws iPhone and iPad frames in code; Apple's marketing guidelines ask for its own product images. Every new option avoids this.

## After the pick

Move the winner from `designs/<n>/` to the root (`../assets/` becomes `assets/`), remove `noindex`, add the visit counter, update `automation/` so the daily job writes new books into the new layout, check on a real iPhone, then publish with Brett's OK. Delete `designs/`.

To change a draft, edit `designs/src/<n>/` and run `python3 designs/tools/build.py`.
