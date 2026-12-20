# Once Upon a Fold · Website · Automatic updates

Brett's rule (Dec 19 2026): onceuponafold.com updates itself for every new book, feature and price
change, without waiting on him. It shows what a parent gets **today** from the App Store: never a
version that is still in review, on TestFlight or rejected. Pushing to `main` publishes the site.

A scheduled Claude run does this once a day. This file is its playbook.

## The daily run

1. **What is live.** `python3 automation/live_store.py` prints the App Store version, date and
   What's New. It skips Apple's cache and asks four storefronts, because the plain lookup
   can show yesterday's version for up to a day (it missed 1.0.7 on Dec 20 2026). Compare its version with `liveInAppStore.version` in `automation/live.json`.
2. **Holds.** If `hold` in `live.json` names the live version, change nothing and send no message.
   **Nothing new?** Run the checks below against the facts for the live version. If they pass, stop:
   no commit, no message. If they fail, someone edited the site wrongly: fix it the same way as a
   new version (steps 4 to 8).
3. **New version is live.** Clone `brettlindsey/onceuponafold-app` and fetch its branches with
   history (`git fetch --depth=600 origin '+refs/heads/*:refs/remotes/origin/*'`). Then
   `python3 automation/app_facts.py <app> --version <live version> > /tmp/facts.json`. It finds
   the App Store build from `docs/reports/release-<version>/submission.md` and reads that commit:
   books on sale (`StoryLibrary.released`), titles, free book, languages and how buying works.
   No release record means stop and tell Brett (step 9); never guess from a branch head.
4. **Prices.** Check the facts' price against `docs/DECISIONS.md` and the project's pricing notes.
   If they disagree, stop and tell Brett.
5. **Prepared pages.** If `prepared` in `live.json` has this version, put back those pages
   (`git checkout <siteCommit> -- index.html support.html privacy.html`) and go to step 7.
6. **Edit the pages, inside today's design only:**
   - Bookshelf (`index.html#books`): one `<article class="book">` per book on sale, in the app's
     order, six to a plank, then the "More books on the way" card. A new book gets a `New` tag;
     remove `New` from books that have been out for over 30 days. Its picture is the book's hero,
     cut from the app's own painting (`OnceUponAFold/Assets.xcassets/p_<prefix>_*.imageset`),
     trimmed, about 300 px tall, saved as `assets/chars/<name>.webp`. Pick a `--cloth` colour from
     the book's cover.
   - The sentence under "The bookshelf": how many classic tales and how many stories of our own,
     which book is free, and the price exactly as the app sells it.
   - Support page: the buying and restore answers match how the app sells books.
   - New features parents can see (from What's New): add or update one line in "Made for
     storytime" or the support answers. Words come from What's New and the app; never promise
     what the app doesn't do.
   - Bump `site.css?v=` to today's date on every page you touched.
7. **Checks, all must pass:** `python3 automation/check_site.py /tmp/facts.json`. It fails on a book
   that is missing or not on sale, a wrong count or price, a promise the app can't keep, words aimed
   at children or pressuring parents, a new outside host, or a broken link or picture. Then
   `node automation/shoot.js /tmp/site-shots` and look at every photo at phone and computer width.
8. **Publish.** Commit to `main` with a plain message ("Site matches app 1.0.8: adds The Sea Says
   Shh"), update `live.json` (`liveInAppStore`, `siteMatches`), push, then check the live site shows it within 10
   minutes (`curl -s https://onceuponafold.com/ | grep <new title>`).
9. **Tell Brett** in a short plain note: what changed on the site and why (the version that went
   live), with the phone photo. If the run stopped, say exactly what it needs from him.

## Never, without Brett's OK

- A new section, layout, colour scheme, font or animation (taste decisions).
- Anything that changes the privacy page's promises, or adds a script, font, video player or
  counter from a new outside host.
- Prices, sales or offers that aren't live in the App Store. No "price going up" pressure.
- Words aimed at children. The site speaks to parents.
- Books that are not on sale yet, even as "coming soon" titles.

If a change needs one of these, make a pull request instead of pushing to `main`, and tell Brett.
