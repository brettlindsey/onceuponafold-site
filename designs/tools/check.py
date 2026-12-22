#!/usr/bin/env python3
"""Run the live site's own fact check (automation/check_site.py) on every design. Usage: tools/check.py <facts.json>"""
import json, os, sys
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(HERE), "automation"))
import check_site
facts, bad = json.load(open(sys.argv[1], encoding="utf-8")), 0
for n in range(1, 9):
    check_site.ROOT = os.path.join(HERE, str(n))
    problems = check_site.check(facts)
    bad += len(problems)
    print(f"{n}: " + ("PASS" if not problems else "\n   ".join(["FAIL", *problems])))
sys.exit(bool(bad))
