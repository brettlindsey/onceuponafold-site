# Once Upon: Story Books · Website · Automatic updates

Brett's rule (Dec 19 2026): onceuponstorybooks.com (onceuponafold.com until Jan 1 2027) updates itself for every new book, feature and price
change, without waiting on him. It shows what a parent gets **today** from the App Store: never a
version that is still in review, on TestFlight or rejected. Pushing to `main` publishes the site.

**One exception (Brett, Jan 2 2027):** the site already shows 2.0, prices included, while the App Store still has 1.0.8.
`hold` in `live.json` keeps the daily run from changing it back. When 2.0 is live, take `hold` out and go on with step 3.

A scheduled Claude run does this once a day. This file is its playbook.

## The daily run

1. **What is live.** `python3 automation/live_store.py` prints the App Store version, date and
   What's New. It skips Apple's cache and asks four storefronts, because the plain lookup
   can show yesterday's version for up to a day (it missed 1.0.7 on Dec 20 2026). Compare its version with `liveInAppStore.version` in `automation/live.json`.
2. **Holds.** If `hold` in `live.json` names the live version, change nothing and send no message.
   **Nothing new?** Run the checks below against the facts for the live version. If they pass, go
   to step 10 (the Coming soon shelf) and change nothing else. If they fail, someone edited the site wrongly: fix it the same way as a
   new version (steps 4 to 8).
3. **New version is live.** Clone `brettlindsey/onceuponstorybooks-app` and fetch its branches with
   history (`git fetch --depth=600 origin '+refs/heads/*:refs/remotes/origin/*'`). Then
   `python3 automation/app_facts.py <app> --version <live version> > /tmp/facts.json`. It finds
   the App Store build from `docs/reports/release-<version>/submission.md` and reads that commit:
   books on sale (`StoryLibrary.released`), titles, free book, languages and how buying works.
   No release record means stop and tell Brett (step 9); never guess from a branch head.
4. **Prices.** Check the facts' price against `docs/DECISIONS.md` and the project's pricing notes.
   If they disagree, stop and tell Brett.
5. **Prepared pages.** If `prepared` in `live.json` has this version, its pages were made ahead of the release and wait
   on a branch. Take them: `git fetch origin <siteBranch>` then
   `git checkout FETCH_HEAD -- index.html support.html privacy.html assets CLAUDE.md _config.yml automation`, then
   `git checkout HEAD -- automation/live.json` (today's copy is the right one). If `main`'s pages changed after that
   branch was last updated, carry those changes over; the Coming soon block doesn't count, step 10 rebuilds it. If the branch is gone, the same commits
   are on its pull request (`git fetch origin refs/pull/<number>/head`). `needsBrettsOK`
   names wording that waits for him: publish the rest, and say plainly what still needs his yes. Remove the entry from `prepared`, then run
   step 10's script and go to step 7. A book that didn't make it into the release fails the check: take it off the
   shelf and correct the counts. Pages from before 2.0 have an older design and don't work with today's `site.css`, so never restore those.
6. **Edit the pages, inside today's design only** ("From morning to night", made for 2.0 in January 2027):
   - The three shelves (`index.html#books`): one `<article class="book">` per book on sale: the classics on the meadow,
     our own stories on the sea (day) and the night sky (bedtime). Copy the shape of the ones there:
     - `id` is the book's id in the app (`onceuponstorybooks.com/#<id>` opens that book), `--cloth` its cover color.
     - `<span class="tag">`: `Free` on the free book, or `New`. A new book gets `New`; remove it from books that have
       been out for over 30 days.
     - The pictures: `assets/books/<id>.webp` (the app's own cover painting, `cover_<id>_day`, 440 px wide) and
       `assets/books/<id>-hero.webp` (the cover's hero, trimmed, 420 px tall). `coming_soon.py` has the code that cuts both.
     - `<p class="twist">`: one short, warm line on what is funny or different in our telling, under 55
       characters, speaking to parents. Only what really happens in the book (its words are in
       `Books/*.json`). No filler, never a promise.
     - `<p class="part">`: what the child does in that book (every book has exactly one such moment), said to the parent.
     - `data-say-name` and `data-hear`: one short funny line (2 to 5 seconds) by a main character, in the
       app's own English recording: `automation/voice_clip.sh <app> <voice file> <name>`, then
       "Hear Kabir" (who is speaking). Never generate a new voice.
     - `assets/peeks/<id>.mp4` and `.webp`: the book's own moment, 4 to 7 seconds without sound, 800 x 500, and its first
       picture. Cut it from a recording of the app, or render it as `docs/reports/website-2027-01-02/src` in the app repo does.
   - The heading ("Twenty-one books. Take one off the shelf.") and the sentence under it: how many classic tales and how many
     stories of our own. The meta description has the number too.
   - The price card (`#grown-ups`): the prices exactly as the app sells them (by the month, and once), and which book is free.
   - Support page: the buying and restore answers match how the app sells books.
   - New features parents can see (from What's New): add or update one line in "Their face. Your voice.", "Now on the big
     screen, too." or the support answers. Words come from What's New and the app; never promise what the app doesn't do.
   - The big scenes (the huff, the beanstalk, the sleepy Moon, everyone asleep) stay as they are. How they were made, and
     how to make them again, is in the app repo: `docs/reports/website-2027-01-02/src/README.md`. If a scene's book ever
     leaves the app or its line stops being true, tell Brett.
   - Never write the support email address into a page (Brett, Dec 22 2026). The "Email Support" button on
     the Support page puts it together when tapped; everything else links to `support.html#email`.
   - Bump `site.css?v=` and `site.js?v=` to today's date on every page if you touched those files.
7. **Checks, all must pass:** `python3 automation/check_site.py /tmp/facts.json`. It fails on a book
   that is missing or not on sale, a wrong count or price, a promise the app can't keep, words aimed
   at children or pressuring parents, a new outside host, or a broken link, picture, film or sound. Then
   `node automation/shoot.js /tmp/site-shots` (it fails on missing files, script errors, a huff button or a book that
   doesn't work, and pages too wide for the screen) and look at every photo, phone and computer: the homepage scene by
   scene, an open book, Support and Privacy.
8. **Publish.** Commit to `main` with a plain message ("Site matches app 1.0.8: adds The Sea Says
   Shh"), update `live.json` (`liveInAppStore`, `siteMatches`), push, then check the live site shows it within 10
   minutes (`curl -s https://onceuponstorybooks.com/ | grep <new title>`).
9. **Tell Brett** (after step 10) in a short plain note: what changed on the site and why (the version that went
   live), with the phone photo. If the run stopped, say exactly what it needs from him.

10. **Coming soon shelf (every run, also when nothing else changed).** Brett's rule (Dec 20 2026):
    every book we are making shows on the homepage under "Coming soon", without asking him each
    time, and leaves that shelf the day it goes on sale. He picked the look (faded pictures, the gold
    "Coming soon" tag, a shelf of its own under the bookshelf).
    - If the app repo isn't cloned yet, clone it and fetch every branch as in step 3, and make the
      facts for the live version (`app_facts.py <app> --version <live version> > /tmp/facts.json`).
    - `python3 automation/coming_soon.py <app> /tmp/facts.json` (needs Pillow: `pip install pillow`).
      A book counts as being made when it is in `StoryLibrary.released` or `comingNext` on an app
      branch with a commit in the last 21 days, and isn't on sale in the live app. Books the app keeps in any other
      list never show. Books with no
      painted hero yet are listed under `waitingForArt` and appear once they have one.
    - `"changed": false` and nothing else changed: stop. No commit, no message.
    - Otherwise run the checks (step 7) and look at the Coming soon shelf in the photos at phone and
      computer width. Then commit ("Site: Coming soon adds The Sleepover Tent"), push to `main` and
      check the live site, as in step 8. No approval needed. Tell Brett in one line what was added or
      removed, as a note, not a question.
    - Never edit the block between `<!-- coming-soon:start -->` and `<!-- coming-soon:end -->` by
      hand: coming_soon.py owns it. Never give a coming-soon book a price, a date, a link, a Free or
      New tag or "pre-order"; check_site.py fails on each of these.
    - When a coming-soon book goes on sale, step 6 puts it on the main shelf with `New` (its pictures
      are already in `assets/books/`), and coming_soon.py drops it from Coming soon in the
      same run.

## Never, without Brett's OK

- A new section, layout, colour scheme, font or animation (taste decisions).
- Anything that changes the privacy page's promises, or adds a script, font, video player or
  counter from a new outside host.
- Prices, sales or offers that aren't live in the App Store. No "price going up" pressure.
- Words aimed at children. The site speaks to parents.
- Books that are not on sale yet anywhere except the Coming soon shelf (step 10).

If a change needs one of these, make a pull request instead of pushing to `main`, and tell Brett.
