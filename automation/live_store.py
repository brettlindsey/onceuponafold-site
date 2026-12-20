#!/usr/bin/env python3
"""What the App Store shows parents right now: the live version, its date and its What's New.

    python3 automation/live_store.py

Uses Apple's public lookup (itunes.apple.com/lookup, no sign-in, nothing about the visitor is sent).
A version that is waiting for review or was rejected does not show here; only what parents can download.

Apple's lookup sits behind a cache that can serve an old answer for up to a day (on Dec 20 2026 the
US answer still said 1.0.5 twelve hours after 1.0.7 went live, `x-cache: TCP_HIT`). So every request
carries a fresh `_` parameter, which gets a new answer, and several storefronts are asked: the
highest version any of them shows is the live one, since a release goes out everywhere at once.
"""
import json
import sys
import time
import urllib.request

APP_ID = "6826041039"
COUNTRIES = ("us", "gb", "ca", "au")


def lookup(country):
    url = f"https://itunes.apple.com/lookup?id={APP_ID}&country={country}&_={time.time_ns()}"
    req = urllib.request.Request(url, headers={"Cache-Control": "no-cache", "Pragma": "no-cache"})
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.load(r)
    if not data.get("results"):
        return None
    app = data["results"][0]
    return {
        "version": app["version"],
        "released": app.get("currentVersionReleaseDate"),
        "whatsNew": app.get("releaseNotes", ""),
        "price": app.get("formattedPrice"),
        "url": app.get("trackViewUrl"),
        "country": country,
    }


def key(version):
    return [int(x) for x in version.split(".") if x.isdigit()]


def live(countries=COUNTRIES):
    found, errors = [], []
    for country in countries:
        try:
            answer = lookup(country)
        except (OSError, ValueError, KeyError) as e:
            errors.append(f"{country}: {e}")
            continue
        if answer:
            found.append(answer)
    if not found:
        sys.exit(f"The App Store lookup found no app {APP_ID} ({'; '.join(errors) or 'no results'})")
    best = dict(max(found, key=lambda a: key(a["version"])))
    # The price and link are the US store's, whichever storefront showed the newest version.
    us = next((a for a in found if a["country"] == "us"), None)
    best["price"] = us["price"] if us else None
    best["url"] = us["url"] if us else best["url"].replace(f"/{best['country']}/", "/us/", 1)
    best["seen"] = {a["country"]: a["version"] for a in found}
    return best


if __name__ == "__main__":
    print(json.dumps(live(), indent=2, ensure_ascii=False))
