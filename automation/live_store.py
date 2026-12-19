#!/usr/bin/env python3
"""What the App Store shows parents right now: the live version, its date and its What's New.

    python3 automation/live_store.py

Uses Apple's public lookup (itunes.apple.com/lookup, no sign-in, nothing about the visitor is sent).
A version that is waiting for review or was rejected does not show here; only what parents can download.
"""
import json
import sys
import urllib.request

APP_ID = "6826041039"


def live(country="us"):
    url = f"https://itunes.apple.com/lookup?id={APP_ID}&country={country}"
    with urllib.request.urlopen(url, timeout=30) as r:
        data = json.load(r)
    if not data.get("results"):
        sys.exit(f"The App Store lookup found no app {APP_ID} in {country}")
    app = data["results"][0]
    return {
        "version": app["version"],
        "released": app.get("currentVersionReleaseDate"),
        "whatsNew": app.get("releaseNotes", ""),
        "price": app.get("formattedPrice"),
        "url": app.get("trackViewUrl"),
    }


if __name__ == "__main__":
    print(json.dumps(live(), indent=2, ensure_ascii=False))
