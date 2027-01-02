#!/usr/bin/env python3
"""What the App Store version of Once Upon: Story Books actually contains, read from the app repo.

The website must never promise more than the app a parent downloads today. This script reads one
commit of brettlindsey/onceuponstorybooks-app and prints the facts the site is checked against:

    python3 automation/app_facts.py <app-repo-path> <commit>            facts for that commit
    python3 automation/app_facts.py <app-repo-path> --version 1.0.7     find the App Store build of
                                                                         1.0.7, then its facts

Facts: version and build, the books on sale (in shelf order, English titles), which book is free,
the reading languages, and how buying works (one Every Book purchase, or a price per book).
Prices come from the app's StoreKit file, which mirrors App Store Connect; the run's playbook says
to stop if they disagree with docs/DECISIONS.md.
"""
import json
import os
import re
import subprocess
import sys

LIVE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "live.json")
PBX = "OnceUponAFold.xcodeproj/project.pbxproj"
STORY = "OnceUponAFold/Models/Story.swift"


def git(repo, *args, check=True):
    out = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True)
    if check and out.returncode != 0:
        sys.exit(f"git {' '.join(args)} failed: {out.stderr.strip()}")
    return out.stdout


def show(repo, commit, path, check=True):
    return git(repo, "show", f"{commit}:{path}", check=check)


def setting(pbx, name):
    """The app's value: the highest one in the project (widgets can lag behind at 1.0)."""
    values = re.findall(name + r" = ([0-9.]+);", pbx)
    return max(values, key=lambda v: [int(x) for x in v.split(".")]) if values else None


def story_list(text, name):
    """Swift type names in `static let <name>: [Story] = [...]` (the Release branch of #if DEBUG)."""
    found = None
    for m in re.finditer(r"static let " + name + r": \[Story\] = (\[.*?\]|\w+)", text, re.S):
        found = m.group(1)  # the last one is the #else (Release) branch
    if found is None:
        return None
    if not found.startswith("["):
        return story_list(text, found)  # `all = released`
    return re.findall(r"(\w+)\.story\b", found)


def released_types(text):
    return story_list(text, "released") or story_list(text, "all")


def book_jsons(repo, commit):
    """Every Books/<id>.json, keyed by book id."""
    out = {}
    for path in git(repo, "ls-tree", "--name-only", commit, "Books/").split():
        if path.endswith(".json") and not path.split("/")[-1].startswith("_"):
            book = json.loads(show(repo, commit, path))
            out[book["id"]] = book
    return out


def book_for(repo, commit, type_name, by_id):
    """The book a story type draws (the first `id: "..."` in Stories/<Type>.swift that names a book),
    and whether it is free (its story sets no `productID:`)."""
    src = show(repo, commit, f"OnceUponAFold/Stories/{type_name}.swift")
    free = not re.search(r'\bproductID: *"', src)
    for found in re.findall(r'\bid: *"([a-z0-9-]+)"', src):
        if found in by_id:
            return by_id[found], free
    sys.exit(f"{type_name} is on sale but names no Books/*.json id")


def storekit_prices(repo, commit):
    data = json.loads(show(repo, commit, "OnceUponAFold.storekit"))
    prices = {}
    for p in data.get("products", []) + data.get("nonRenewingSubscriptions", []):
        prices[p["productID"]] = p["displayPrice"]
    return prices


def subscriptions(repo, commit):
    """The prices of the subscriptions in the StoreKit file (from 2.0: every book, by the month)."""
    data = json.loads(show(repo, commit, "OnceUponAFold.storekit"))
    return sorted({f"${s['displayPrice']}" for g in data.get("subscriptionGroups", []) for s in g.get("subscriptions", [])})


def facts(repo, commit):
    pbx = show(repo, commit, PBX)
    story = show(repo, commit, STORY)
    by_id = book_jsons(repo, commit)
    books, free = [], []
    for t in released_types(story):
        book, is_free = book_for(repo, commit, t, by_id)
        books.append({"id": book["id"], "title": book["text"]["en"]["title"]})
        if is_free:
            free.append(book["text"]["en"]["title"])
    every_id = re.search(r'static let everyBookProductID *= *"([^"]+)"', story)
    prices = storekit_prices(repo, commit)
    if every_id:
        every = prices.get(every_id.group(1))
        if not every:
            sys.exit(f"The app sells {every_id.group(1)} but the StoreKit file has no price for it")
        buying = {"model": "every-book", "everyBook": f"${every}", "prices": [f"${every}"]}
        monthly = subscriptions(repo, commit)
        if monthly:
            buying["monthly"] = monthly[0]
            buying["prices"] = monthly + buying["prices"]
    else:
        per_book = sorted({v for k, v in prices.items() if k != "book.test" and not k.split(".")[-2:-1] == ["bundle"]
                           and not k.endswith(".everybook")})
        bundle = prices.get("com.brettlindsey.OnceUponAFold.bundle.launch")
        buying = {"model": "per-book", "perBook": [f"${p}" for p in per_book],
                  "bundle": f"${bundle}" if bundle else None,
                  "prices": [f"${p}" for p in per_book] + ([f"${bundle}"] if bundle else [])}
    config = json.loads(show(repo, commit, "Books/_config.json"))
    return {
        "version": setting(pbx, "MARKETING_VERSION"),
        "build": setting(pbx, "CURRENT_PROJECT_VERSION"),
        "commit": git(repo, "rev-parse", commit).strip(),
        "books": books,
        "free": free,
        "notOnSale": sorted(b["text"]["en"]["title"] for i, b in by_id.items()
                            if i not in {x["id"] for x in books}),
        "languages": config["offered"],
        "buying": buying,
    }


def find_release(repo, version):
    """The commit of the App Store build for `version`, from its release record.

    Release threads write docs/reports/release-<version>/submission.md with a `| Build | <n> ...` row.
    The build commit is the one that set CURRENT_PROJECT_VERSION to that number."""
    path = f"docs/reports/release-{version}/submission.md"
    branches = [b.strip() for b in git(repo, "branch", "-r", "--format=%(refname:short)").splitlines()]
    for branch in branches:
        record = show(repo, branch, path, check=False)
        m = re.search(r"\|\s*Build\s*\|\s*([0-9]{6}\.[0-9]{3,4})", record)
        if not m:
            continue
        build = m.group(1)
        hits = git(repo, "log", "--format=%H", "-S", f"CURRENT_PROJECT_VERSION = {build};", branch, "--", PBX).split()
        for commit in reversed(hits):  # oldest first: the commit that introduced the build number
            if setting(show(repo, commit, PBX), "CURRENT_PROJECT_VERSION") == build:
                return commit
    known = json.load(open(LIVE, encoding="utf-8")).get("liveInAppStore", {})
    if known.get("version") == version and known.get("appCommit"):
        return known["appCommit"]  # an old release with no record (1.0.5): its commit, found by hand
    sys.exit(f"No App Store build record for {version} (looked for {path} on every branch). "
             "Fetch more history or add the release record, then run again.")


if __name__ == "__main__":
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    repo = sys.argv[1]
    if sys.argv[2] == "--version":
        result = facts(repo, find_release(repo, sys.argv[3]))
        result["version"] = sys.argv[3]  # the App Store's number (1.0.5 was set while archiving)
    else:
        result = facts(repo, sys.argv[2])
    print(json.dumps(result, indent=2, ensure_ascii=False))
