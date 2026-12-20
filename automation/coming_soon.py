#!/usr/bin/env python3
"""Fills the "Coming soon" shelf on the homepage with the books being made right now.

Brett's rule (Dec 20 2026): every book we are actively working on appears on onceuponafold.com
under "Coming soon", without asking him each time, and moves to the main shelf the day it goes
on sale. He picked the look: a shelf of its own under the bookshelf, pencil-grey pictures, dashed
edges and the same gold tag as Free and New ("Coming soon").

    python3 automation/coming_soon.py <app-repo-path> <facts.json> [--days 21] [--dry-run]

<facts.json> is app_facts.py's output for the App Store version parents can download today.
The app repo needs every branch fetched (`git fetch --depth=600 origin '+refs/heads/*:refs/remotes/origin/*'`).

Which books: a book is "being made" when it is listed in `StoryLibrary.released` or
`StoryLibrary.comingNext` (OnceUponAFold/Models/Story.swift) on an app branch that had a commit in
the last <days> days, and it is not on sale in the live app. A book whose work stops drops off once
no recent branch lists it. Books with no painted hero yet are left out until they have one.

What it changes: the block between <!-- coming-soon:start --> and <!-- coming-soon:end --> in
index.html, the hero pictures (assets/chars/<hero>.webp, cut from the app's own painting), and
whether the "More books on the way" card shows (only when the Coming soon shelf is empty).
It prints a JSON summary: the books shown and what was added or removed since the last run.
"""
import datetime
import html
import io
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, "index.html")
CHARS = os.path.join(ROOT, "assets", "chars")
STORY = "OnceUponAFold/Models/Story.swift"
CATALOG = "OnceUponAFold/Art/PaintedArtCatalog.swift"
START, END = "<!-- coming-soon:start -->", "<!-- coming-soon:end -->"
PER_PLANK = 6   # six to a plank on a computer, three a row on a phone (like the main shelf)
HERO_HEIGHT = 300


def git(repo, *args, binary=False, check=True):
    out = subprocess.run(["git", "-C", repo, *args], capture_output=True)
    if check and out.returncode != 0:
        sys.exit(f"git {' '.join(args)} failed: {out.stderr.decode().strip()}")
    return out.stdout if binary else out.stdout.decode()


def show(repo, ref, path, binary=False):
    return git(repo, "show", f"{ref}:{path}", binary=binary, check=False)


def story_types(text, name):
    """Swift type names in every `static let <name>: [Story] = [...]` (Debug and Release)."""
    found = []
    for m in re.finditer(r"static let " + name + r": \[Story\] = \[(.*?)\]", text, re.S):
        found += [t for t in re.findall(r"(\w+)\.story\b", m.group(1)) if t not in found]
    return found


def recent_branches(repo, days):
    """(branch, commit time, [story types]) for app branches with a commit in the last `days` days."""
    since = datetime.datetime.now(datetime.timezone.utc).timestamp() - days * 86400
    out = []
    for line in git(repo, "for-each-ref", "--format=%(refname:short) %(committerdate:unix)", "refs/remotes/origin").splitlines():
        ref, stamp = line.rsplit(" ", 1)
        if ref.endswith("/HEAD") or int(stamp) < since:
            continue
        story = show(repo, ref, STORY)
        types = story_types(story, "released") + [t for t in story_types(story, "comingNext")
                                                   if t not in story_types(story, "released")]
        if types:
            out.append((ref, int(stamp), types))
    # The branch furthest along (most books, then newest) sets the order; others add theirs after.
    return sorted(out, key=lambda b: (len(b[2]), b[1]), reverse=True)


def book_on(repo, ref, type_name):
    """id, title, cloth colour and hero picture of a story type on a branch, or None if unreadable."""
    src = show(repo, ref, f"OnceUponAFold/Stories/{type_name}.swift")
    sid = re.search(r'\bid: *"([a-z0-9-]+)"', src)
    hero = re.search(r"\bcoverHero: *\.(\w+)", src)
    cloth = re.search(r"\bcloth: *0x([0-9A-Fa-f]{6})", src)
    prefix = re.search(r'\bstudioPrefix: *"(\w+)"', src)
    if not (sid and hero):
        return None
    try:  # a book still being set up (half-written JSON, no English title yet) is skipped, not fatal
        title = json.loads(show(repo, ref, f"Books/{sid.group(1)}.json"))["text"]["en"]["title"].strip()
    except (ValueError, KeyError, TypeError, AttributeError):
        return None
    if not title:
        return None
    return {"id": sid.group(1), "title": title, "hero": hero.group(1), "prefix": prefix.group(1) if prefix else None,
            "cloth": "#" + cloth.group(1).upper() if cloth else "#B9A88C", "ref": ref}


def hero_png(repo, ref, hero, prefix):
    """The hero's painting (first version) from the app's asset catalogs on that branch: the book's own
    piece (<prefix>/<hero>), or, if the book borrows it, the only piece of that name in the catalog."""
    catalog = show(repo, ref, CATALOG)
    owners = re.findall(r'"(\w+)/' + re.escape(hero) + r'":', catalog)
    owner = prefix if prefix in owners else (owners[0] if len(owners) == 1 else None)
    if not owner:
        return None
    name = f"p_{owner}_{hero}_1.imageset"
    for folder in ("OnceUponAFold/Upcoming.xcassets", "OnceUponAFold/Assets.xcassets"):
        for path in git(repo, "ls-tree", "--name-only", ref, f"{folder}/{name}/").split():
            if path.endswith(".png"):
                return show(repo, ref, path, binary=True)
    return None


def cut_hero(png):
    """Trimmed, HERO_HEIGHT px tall, WebP: the same treatment as every picture on the shelf."""
    from PIL import Image
    im = Image.open(io.BytesIO(png)).convert("RGBA")
    box = im.getchannel("A").point(lambda a: 255 if a > 8 else 0).getbbox()
    if box:
        im = im.crop(box)
    im = im.resize((max(1, round(im.width * HERO_HEIGHT / im.height)), HERO_HEIGHT), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, "WEBP", quality=88, method=6)
    return buf.getvalue()


def coming_books(repo, facts, days):
    on_sale = {b["id"] for b in facts["books"]}
    books, seen, skipped = [], set(), []
    for ref, _, types in recent_branches(repo, days):
        for t in types:
            book = book_on(repo, ref, t)
            if not book or book["id"] in on_sale or book["id"] in seen:
                continue
            png = hero_png(repo, ref, book["hero"], book["prefix"])
            if not png:
                skipped.append(book["title"])
                continue
            seen.add(book["id"])
            book["png"] = png
            books.append(book)
    return books, sorted(set(skipped) - {b["title"] for b in books})


def picture(book):
    """File name of a coming-soon book's picture: named by book id (the-sea-says-shh.webp), so it can
    never replace a picture on the main shelf, which are named by hero (kabir.webp)."""
    return book["id"] + ".webp"


def shelf_html(books):
    if not books:
        return ""
    items = [(f'<article class="book upcoming" style="--cloth:{b["cloth"]}"><span class="tag" aria-hidden="true">Coming soon</span>'
              f'<h3>{html.escape(b["title"], quote=False)}</h3><img src="assets/chars/{picture(b)}" alt=""></article>') for b in books]
    rows = [items[i:i + PER_PLANK] for i in range(0, len(items), PER_PLANK)]
    out = ['<div class="coming-soon">',
           '      <div class="soon-head"><h3 id="soon">Coming soon</h3><p>Books we are making now.</p></div>']
    for row in rows:
        out.append('      <div class="books later" role="list" aria-labelledby="soon">')
        out += ["        " + item.replace("<article ", '<article role="listitem" ', 1) for item in row]
        out.append('      </div>')
        out.append('      <div class="plank" aria-hidden="true"></div>')
    out.append('    </div>')
    return "\n    ".join(out[:1]) + "\n" + "\n".join(out[1:])


def update(repo, facts, days, dry_run=False):
    page = open(INDEX, encoding="utf-8").read()
    if START not in page or END not in page:
        sys.exit(f"index.html has no {START} ... {END} block")
    before = re.findall(r'<article[^>]*class="book upcoming"[^>]*>.*?<h3>(.*?)</h3>',
                        page[page.index(START):page.index(END)], re.S)
    before = [html.unescape(t) for t in before]
    books, skipped = coming_books(repo, facts, days)
    block = shelf_html(books)
    new = page[:page.index(START) + len(START)] + ("\n    " + block + "\n    " if block else "\n    ") + page[page.index(END):]
    # The "More books on the way" card shows only when there is no Coming soon shelf.
    new = re.sub(r'<article class="book soon"( hidden)?>', '<article class="book soon" hidden>' if books
                 else '<article class="book soon">', new)
    pictures = []
    for b in books:
        path = os.path.join(CHARS, picture(b))
        data = cut_hero(b["png"])
        if not os.path.exists(path) or open(path, "rb").read() != data:
            pictures.append(os.path.relpath(path, ROOT))
            if not dry_run:
                open(path, "wb").write(data)
    if not dry_run and new != page:
        open(INDEX, "w", encoding="utf-8").write(new)
    titles = [b["title"] for b in books]
    return {"comingSoon": titles,
            "added": [t for t in titles if t not in before],
            "removed": [t for t in before if t not in titles],
            "waitingForArt": skipped,
            "pictures": pictures,
            "changed": new != page or bool(pictures),
            "from": sorted({b["ref"] for b in books})}


if __name__ == "__main__":
    import argparse
    ap = argparse.ArgumentParser(description="Fill the Coming soon shelf from the app repo.")
    ap.add_argument("app_repo")
    ap.add_argument("facts")
    ap.add_argument("--days", type=int, default=21, help="an app branch counts as active work for this many days")
    ap.add_argument("--dry-run", action="store_true", help="report only; change no files")
    a = ap.parse_args()
    facts = json.load(open(a.facts, encoding="utf-8"))
    print(json.dumps(update(a.app_repo, facts, a.days, a.dry_run), indent=2, ensure_ascii=False))
