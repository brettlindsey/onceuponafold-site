#!/usr/bin/env python3
"""Checks onceuponstorybooks.com against what the live app really has, before anything is published.

    python3 automation/check_site.py <facts.json>

<facts.json> comes from automation/app_facts.py for the App Store version parents can download today.
Every check must pass before a push to main (which publishes the site). Each failure names the page,
the problem and what the app has instead. Exit code 1 on any failure.
"""
import html.parser
import json
import os
import re
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ["index.html", "support.html", "privacy.html"]
APP_STORE_ID = "6826041039"
# Only these outside hosts may be loaded by a page (the cookie-free visit counter in assets/visits.js).
# Anything new needs Brett's OK (kids-app rule: no tracking, no third-party code without approval).
ALLOWED_LOAD_HOSTS = {"onceuponstorybooks.com", "abacus.jasoncameron.dev"}
NUMBERS = {w: i for i, w in enumerate(
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen "
    "sixteen seventeen eighteen nineteen".split())}
TENS = {w: 20 + 10 * i for i, w in enumerate("twenty thirty forty fifty sixty seventy eighty ninety".split())}
NUMBERS.update(TENS)
NUMBERS.update({f"{t}-{w}": n + NUMBERS[w] for t, n in TENS.items()
                for w in "one two three four five six seven eight nine".split()})
WORD = r"(?<![\w-])(\w+(?:-\w+)?)"  # a count, "twenty-one" included
LANG_NAMES = {"en": "English", "es": "Spanish", "fr": "French", "de": "German", "ja": "Japanese",
              "it": "Italian", "ko": "Korean", "zh-Hans": "Chinese", "hi": "Hindi"}
# Marketing speaks to parents, never to children, and never pressures.
KID_DIRECTED = [r"\bhey,? kids\b", r"\bask (your|a) (mom|mum|dad|parent|grown-?up)", r"\btell your (mom|mum|dad|parents)",
                r"\bkids,", r"\bboys and girls\b", r"\bbeg\b"]
PRESSURE = [r"\bhurry\b", r"\blimited time\b", r"\bbefore the price (goes up|rises)\b", r"\bprice (will )?ris",
            r"\bact now\b", r"\bdon'?t miss\b", r"\blast chance\b", r"\bonly today\b"]
FILLER = [r"\bseamless", r"\brobust\b", r"\bleverag", r"\belevat", r"\bdelve", r"\bempower", r"\bcutting-edge",
          r"\bgame-?changer", r"\brevolutionar"]


class Page(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.text, self.shelf, self.loads, self.links, self._in_book, self._h3 = [], [], [], [], 0, False
        self.free_tags, self.flags, self.scripts, self._tag, self._script, self._flags = [], 0, [], False, False, 0
        # The Coming soon shelf (coming_soon.py): books being made, kept apart from the books on sale.
        self.says, self.blurbs, self._twist, self.ids, self.seqs = [], [], False, [], []
        self.coming, self.coming_text, self.coming_links, self._coming, self._upcoming = [], [], [], 0, False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = (a.get("class") or "").split()
        if tag == "div" and (self._coming or "coming-soon" in cls):
            self._coming += 1
        if tag == "article" and "upcoming" in cls:
            self._upcoming = True
            self.coming.append({"title": "", "tags": []})
        elif tag == "article" and "book" in cls and "soon" not in cls:
            self._in_book += 1
        if tag == "span" and "tag" in cls and (self._in_book or self._upcoming):
            self._tag = True
        for k in ("data-say", "data-say-name"):
            if a.get(k):
                self.says.append(a[k])
        for k in ("data-wide", "data-tall"):  # the big film at the top, wide and tall
            if a.get(k):
                self.loads.append(a[k])
        if a.get("data-seq"):
            self.seqs.append(a["data-seq"])
        if tag == "article" and "book" in cls and "soon" not in cls and "upcoming" not in cls:
            self.blurbs.append("")
            self.ids.append(a.get("id") or "")
        if tag == "p":
            self._twist = "twist" in cls
        if tag == "script" and not a.get("src"):
            self._script = True
        if tag == "ul" and "flags" in cls:
            self._flags += 1
        if tag == "li" and self._flags:
            self.flags += 1
        if tag == "h3" and (self._in_book or self._upcoming):
            self._h3 = True
            if self._in_book:
                self.shelf.append("")
        if tag in ("script", "img", "source", "video", "iframe") and a.get("src"):
            self.loads.append(a["src"])
        if tag == "source" and a.get("srcset"):
            self.loads.append(a["srcset"])
        if tag == "video" and a.get("poster"):
            self.loads.append(a["poster"])
        if tag == "link" and a.get("href"):
            self.loads.append(a["href"])
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])
            if self._coming:
                self.coming_links.append(a["href"])

    def handle_endtag(self, tag):
        if tag == "span":
            self._tag = False
        if tag == "script":
            self._script = False
        if tag == "ul" and self._flags:
            self._flags -= 1
        if tag == "p":
            self._twist = False
        if tag == "h3":
            self._h3 = False
        if tag == "article" and self._upcoming:
            self._upcoming = False
        elif tag == "article" and self._in_book:
            self._in_book -= 1
        if tag == "div" and self._coming:
            self._coming -= 1

    def handle_data(self, data):
        if self._script:
            self.scripts.append(data)
            return
        if self._coming:
            self.coming_text.append(data)
            if self._upcoming and self._tag and data.strip():
                self.coming[-1]["tags"].append(data.strip())
            elif self._upcoming and self._h3:
                self.coming[-1]["title"] += data
            return
        self.text.append(data)
        if self._tag and data.strip().lower() == "free":
            self.free_tags.append(len(self.shelf))  # the title that follows the tag
        if self._twist and self.blurbs:
            self.blurbs[-1] += data
        if self._h3:
            self.shelf[-1] += data


def norm(s):
    return re.sub(r"\s+", " ", s.replace("’", "'")).strip()


def check_coming(name, page, on_sale):
    """Books on the Coming soon shelf are clearly not for sale yet: each carries the Coming soon tag
    and nothing else, none is on sale already, and the shelf has no prices, links or dates."""
    problems = []
    titles = [norm(b["title"]) for b in page.coming]
    for b, t in zip(page.coming, titles):
        if not t:
            problems.append(f"{name}: a Coming soon book has no title")
        if t in on_sale:
            problems.append(f"{name}: '{t}' is on sale in the live app; it belongs on the bookshelf, not under Coming soon")
        if [x.lower() for x in b["tags"]] != ["coming soon"]:
            problems.append(f"{name}: '{t}' under Coming soon has the tags {b['tags']}; it needs exactly 'Coming soon'")
    for t in sorted({t for t in titles if titles.count(t) > 1}):
        problems.append(f"{name}: '{t}' is on the Coming soon shelf twice")
    # Words around the books (heading, tags); titles are left out so "A New Friend" or "May I..." pass.
    text = norm(" ".join(page.coming_text)).lower()
    for t in titles:
        text = text.replace(t.lower(), " ")
    if re.search(r"\$\d|\bfree\b|\bnew\b", text):
        problems.append(f"{name}: the Coming soon shelf mentions a price, Free or New; it must only say Coming soon")
    if re.search(r"\b(january|february|march|april|may|june|july|august|september|october|november|december|"
                 r"tomorrow|next week|next month|this week|this month|20\d\d)\b", text):
        problems.append(f"{name}: the Coming soon shelf promises a date; it must not")
    if page.coming_links:
        problems.append(f"{name}: the Coming soon shelf links to {page.coming_links}; its books can't be opened or bought yet")
    return problems


def check(facts):
    problems = []
    on_sale = [norm(b["title"]) for b in facts["books"]]
    free = [norm(t) for t in facts["free"]]
    not_on_sale = [norm(t) for t in facts.get("notOnSale", [])]
    buying = facts["buying"]
    for name in PAGES:
        path = os.path.join(ROOT, name)
        if not os.path.exists(path):
            problems.append(f"{name}: missing")
            continue
        page = Page()
        page.feed(open(path, encoding="utf-8").read())
        text = norm(" ".join(page.text))
        low = text.lower()

        if name == "index.html":
            shelf = [norm(t) for t in page.shelf]
            for t in on_sale:
                if t not in shelf:
                    problems.append(f"{name}: '{t}' is on sale in the app but not on the bookshelf")
            for t in shelf:
                if t not in on_sale:
                    problems.append(f"{name}: the bookshelf shows '{t}', which isn't on sale in the live app")
            for t, blurb in zip(shelf, page.blurbs):
                if not blurb.strip():
                    problems.append(f"{name}: '{t}' has no line under its title (the <p class=\"twist\">)")
            # Each book opens (assets/site.js): it needs its cover, its hero, and the short film of its own moment.
            for b in page.ids:
                for f in (f"books/{b}.webp", f"books/{b}-hero.webp", f"peeks/{b}.mp4", f"peeks/{b}.webp"):
                    if not b or not os.path.exists(os.path.join(ROOT, "assets", f)):
                        problems.append(f"{name}: assets/{f} doesn't exist")
            counts = dict(re.findall(r"(\w+): (\d+)", re.search(r"var SEQ = \{(.*?)\}", open(os.path.join(ROOT, "assets", "site.js"), encoding="utf-8").read()).group(1)))
            for q in page.seqs:
                for shape in ("wide", "land", "mid", "tall"):
                    have = len([f for f in os.listdir(os.path.join(ROOT, "assets", "seq", f"{q}-{shape}")) if f.endswith(".webp")]) if os.path.isdir(os.path.join(ROOT, "assets", "seq", f"{q}-{shape}")) else 0
                    if have != int(counts.get(q, 0)):
                        problems.append(f"{name}: assets/seq/{q}-{shape} has {have} pictures; site.js expects {counts.get(q)}")
            tagged = sorted(shelf[i] for i in page.free_tags if i < len(shelf))
            if tagged != sorted(free):
                problems.append(f"{name}: the Free tag is on {tagged or 'no book'}; the app's free book is {free}")
            for m in re.finditer(r"([A-Z][\w' ]+?) (?:is|are) free\b", text):
                if not any(t.lower().endswith(m.group(1).lower()) or m.group(1).lower().endswith(t.lower())
                           for t in free) and m.group(1).lower() not in ("it", "the app", "the first book"):
                    problems.append(f"{name}: says '{m.group(0)}'; the app's free book is {free}")
            if page.flags and page.flags != len(facts["languages"]):
                problems.append(f"{name}: lists {page.flags} languages; the app reads in {len(facts['languages'])}")
            problems += check_coming(name, page, on_sale)

        langs = len(facts["languages"])
        for m in re.finditer(WORD + r" languages\b", low):
            n = NUMBERS.get(m.group(1), int(m.group(1)) if m.group(1).isdigit() else None)
            if n is not None and n != langs:
                problems.append(f"{name}: says '{m.group(0)}'; the app reads in {langs}")

        # Titles of books that aren't on sale must not appear anywhere.
        for t in not_on_sale:
            if t.lower() in low:
                problems.append(f"{name}: mentions '{t}', which isn't on sale in the live app")

        # Book counts: "ten books", "eight classic tales ... two bedtime stories of our own".
        total = len(on_sale)
        # "three books where your child blows on the phone" (Privacy, Brett's words) counts some of them, not all.
        for m in re.finditer(WORD + r" (?:pop-up )?(?:story ?)?books\b(?! where your child blows)", low):
            n = NUMBERS.get(m.group(1), int(m.group(1)) if m.group(1).isdigit() else None)
            if n is not None and n != total:
                problems.append(f"{name}: says '{m.group(0)}'; the app has {total} books")
        parts = [NUMBERS.get(m.group(1)) for m in
                 re.finditer(WORD + r" (?:classic tales|classic fairy tales|bedtime stories of our own|stories of our own)", low)]
        if parts and None not in parts and sum(parts) != total:
            problems.append(f"{name}: the shelf description adds up to {sum(parts)} books; the app has {total}")

        # Prices: every price on the site is a real price in the live app, said the right way.
        for p in sorted(set(re.findall(r"\$\d+(?:\.\d\d)?", text))):
            if p not in buying["prices"]:
                problems.append(f"{name}: shows {p}; the live app's prices are {', '.join(buying['prices'])}")
        if buying["model"] == "per-book" and re.search(r"unlocks? every|every other book|every new book|every book we add|"
                                                        r"\bevery book\b (purchase|unlock)|one purchase", low):
            problems.append(f"{name}: promises one purchase for every book, but the live app sells books one by one")
        if buying.get("monthly") and re.search(r"no subscription|one price", low):
            problems.append(f"{name}: says there is no subscription, but the live app has one")
        if not buying.get("monthly") and re.search(r"\ba month\b|subscribe", low):
            problems.append(f"{name}: talks about a subscription, but the live app has none")
        if buying["model"] == "every-book" and re.search(r"\bper book\b|\beach book (costs|is)\b", low):
            problems.append(f"{name}: talks about a price per book, but the live app has one Every Book purchase")

        everything = (low + " " + norm(" ".join(page.coming_text)).lower()).strip()
        for label, patterns in (("speaks to children", KID_DIRECTED), ("pressures parents", PRESSURE),
                                ("uses filler words", FILLER)):
            for pat in patterns:
                m = re.search(pat, everything)
                if m:
                    problems.append(f"{name}: {label}: '{m.group(0)}'")

        for say in sorted(set(page.says)):
            if not os.path.exists(os.path.join(ROOT, "assets", "snd", say + ".mp3")):
                problems.append(f"{name}: the sound assets/snd/{say}.mp3 doesn't exist")
        for src in page.loads:
            u = urllib.parse.urlparse(src)
            if u.scheme in ("http", "https"):
                if u.hostname not in ALLOWED_LOAD_HOSTS:
                    problems.append(f"{name}: loads from {u.hostname}, a new outside host (needs Brett's OK)")
            elif not u.scheme and not src.startswith("#"):
                local = os.path.join(ROOT, urllib.parse.unquote(u.path))
                if not os.path.exists(local):
                    problems.append(f"{name}: {u.path} doesn't exist")
        # Outside hosts called from code: inline scripts and the site's own .js files.
        code = " ".join(page.scripts)
        for js in page.loads:
            if js.split("?")[0].endswith(".js") and not urllib.parse.urlparse(js).scheme:
                local = os.path.join(ROOT, urllib.parse.unquote(js.split("?")[0]))
                if os.path.exists(local):
                    code += open(local, encoding="utf-8").read()
        for host in set(re.findall(r"https?://([a-z0-9.-]+)", code)):
            if host not in ALLOWED_LOAD_HOSTS:
                problems.append(f"{name}: its code calls {host}, a new outside host (needs Brett's OK)")
        raw = open(os.path.join(ROOT, name), encoding="utf-8").read()
        if re.search(r"[\w.+-]+(@|&#64;|&#x40;|\s*\[at\]\s*)\w[\w-]*(\.|\s*\[dot\]\s*)\w+", raw + " " + code, re.I):
            problems.append(f"{name}: shows an email address; it may only appear after a tap (assets/site.js)")
        for href in page.links:
            u = urllib.parse.urlparse(href)
            if u.hostname == "apps.apple.com" and APP_STORE_ID not in href:
                problems.append(f"{name}: App Store link {href} isn't our app (id{APP_STORE_ID})")
            if u.scheme == "http":
                problems.append(f"{name}: plain-http link {href}")
            if not u.scheme and u.path and not href.startswith(("#", "mailto:")):
                if not os.path.exists(os.path.join(ROOT, urllib.parse.unquote(u.path))):
                    problems.append(f"{name}: link to {u.path}, which doesn't exist")
    return problems


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    facts = json.load(open(sys.argv[1], encoding="utf-8"))
    problems = check(facts)
    for p in problems:
        print("FAIL", p)
    print(f"{len(problems)} problem(s) against app {facts['version']} ({facts['build']})" if problems
          else f"PASS: the site matches app {facts['version']} ({facts['build']})")
    sys.exit(1 if problems else 0)
