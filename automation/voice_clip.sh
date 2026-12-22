#!/bin/bash
# A book's "Hear ..." button on the website: one line from the app's own recording, small enough for a web page.
#   automation/voice_clip.sh <app checkout at the live commit> <voice file, e.g. neem_en_4_2> <name, e.g. kabir-five>
# Voice files are named <book prefix>_en_<page>_<line>; the words are in the book's Books/*.json. Needs ffmpeg.
set -euo pipefail
in="$1/OnceUponAFold/Voices/$2.mp3"; out="$(cd "$(dirname "$0")/.." && pwd)/assets/snd/$3.mp3"
[ -f "$in" ] || { echo "No recording $in" >&2; exit 1; }
ffmpeg -v error -y -i "$in" -ac 1 -ar 44100 -b:a 80k "$out"
echo "assets/snd/$3.mp3"
