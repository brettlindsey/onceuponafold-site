#!/usr/bin/env python3
"""Checks onceuponafold.com against what the live app really has, before anything is published.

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
# Only these outside hosts may be loaded by a page (fonts; the cookie-free visit counter in assets/visits.js).
# Anything new needs Brett's OK (kids-app rule: no tracking, no third-party code without approval).
ALLOWED_LOAD_HOSTS = {"fonts.googleapis.com", "fonts.gstatic.com"}
NUMBERS = {w: i for i, w in enumerate(
    "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen "
    "sixteen seventeen eighteen nineteen twenty".split())}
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

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = (a.get("class") or "").split()
        if tag == "article" and "book" in cls and "soon" not in cls:
            self._in_book += 1
        if tag == "h3" and self._in_book:
            self._h3 = True
            self.shelf.append("")
        if tag in ("script", "img", "source", "video", "iframe") and a.get("src"):
            self.loads.append(a["src"])
        if tag == "video" and a.get("poster"):
            self.loads.append(a["poster"])
        if tag == "link" and a.get("href"):
            self.loads.append(a["href"])
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])

    def handle_endtag(self, tag):
        if tag == "h3":
            self._h3 = False
        if tag == "article" and self._in_book:
            self._in_book -= 1

    def handle_data(self, data):
        self.text.append(data)
        if self._h3:
            self.shelf[-1] += data


def norm(s):
    return re.sub(r"\s+", " ", s.replace("’", "'")).strip()


def check(facts):
    problems = []
    on_sale = [b["title"] for b in facts["books"]]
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
            if not any(t in text for t in facts["free"]):
                problems.append(f"{name}: doesn't name the free book ({', '.join(facts['free'])})")
            langs = [LANG_NAMES.get(c, c) for c in facts["languages"]]
            for word, n in NUMBERS.items():
                if re.search(rf"\b{word} languages\b", low) and n != len(langs):
                    problems.append(f"{name}: says '{word} languages'; the app reads in {len(langs)}")

        # Titles of books that aren't on sale must not appear anywhere.
        for t in facts.get("notOnSale", []):
            if t.lower() in low:
                problems.append(f"{name}: mentions '{t}', which isn't on sale in the live app")

        # Book counts: "ten books", "eight classic tales ... two bedtime stories of our own".
        total = len(on_sale)
        for m in re.finditer(r"\b(\w+) (?:pop-up )?(?:story ?)?books\b", low):
            n = NUMBERS.get(m.group(1))
            if n is not None and n != total:
                problems.append(f"{name}: says '{m.group(0)}'; the app has {total} books")
        parts = [NUMBERS.get(m.group(1)) for m in
                 re.finditer(r"\b(\w+) (?:classic tales|classic fairy tales|bedtime stories of our own|stories of our own)", low)]
        if parts and None not in parts and sum(parts) != total:
            problems.append(f"{name}: the shelf description adds up to {sum(parts)} books; the app has {total}")

        # Prices: every price on the site is a real price in the live app, said the right way.
        for p in sorted(set(re.findall(r"\$\d+(?:\.\d\d)?", text))):
            if p not in buying["prices"]:
                problems.append(f"{name}: shows {p}; the live app's prices are {', '.join(buying['prices'])}")
        if buying["model"] == "per-book" and re.search(r"unlocks? every|every other book|every new book|every book we add|"
                                                        r"\bevery book\b (purchase|unlock)|one purchase", low):
            problems.append(f"{name}: promises one purchase for every book, but the live app sells books one by one")
        if buying["model"] == "every-book" and re.search(r"\bper book\b|\beach book (costs|is)\b", low):
            problems.append(f"{name}: talks about a price per book, but the live app has one Every Book purchase")

        for label, patterns in (("speaks to children", KID_DIRECTED), ("pressures parents", PRESSURE),
                                ("uses filler words", FILLER)):
            for pat in patterns:
                m = re.search(pat, low)
                if m:
                    problems.append(f"{name}: {label}: '{m.group(0)}'")

        for src in page.loads:
            u = urllib.parse.urlparse(src)
            if u.scheme in ("http", "https"):
                if u.hostname not in ALLOWED_LOAD_HOSTS:
                    problems.append(f"{name}: loads from {u.hostname}, a new outside host (needs Brett's OK)")
            elif not u.scheme and not src.startswith("#"):
                local = os.path.join(ROOT, urllib.parse.unquote(u.path))
                if not os.path.exists(local):
                    problems.append(f"{name}: {u.path} doesn't exist")
        for href in page.links:
            u = urllib.parse.urlparse(href)
            if u.hostname == "apps.apple.com" and APP_STORE_ID not in href:
                problems.append(f"{name}: App Store link {href} isn't Once Upon a Fold (id{APP_STORE_ID})")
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
