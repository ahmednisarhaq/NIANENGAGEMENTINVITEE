#!/usr/bin/env bash
# Cut the best 30 seconds of your own track into the invite's music file.
#
# Usage:
#   ./scripts/trim-music.sh <your-song-file> <start-time> [length-in-seconds]
#
# Examples:
#   ./scripts/trim-music.sh ~/Downloads/think-they-call-this-love-acoustic.mp3 2:41
#   ./scripts/trim-music.sh song.m4a 161 30
#
# Tip: play the song, note the minute:second where your favourite part
# (near the end) begins, and pass that as <start-time>.
# Requires ffmpeg (macOS: `brew install ffmpeg`, Windows: `winget install ffmpeg`).

set -euo pipefail

if [ $# -lt 2 ]; then
  sed -n '2,12p' "$0"; exit 1
fi

IN="$1"; START="$2"; LEN="${3:-30}"
DIR="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$DIR/public/assets/music/invite-music.mp3"
FADE_OUT_AT=$(awk "BEGIN{print $LEN-2.5}")

ffmpeg -hide_banner -loglevel error -y -ss "$START" -t "$LEN" -i "$IN" \
  -af "afade=t=in:st=0:d=1.5,afade=t=out:st=${FADE_OUT_AT}:d=2.5,loudnorm=I=-18:TP=-2" \
  -ac 2 -ar 44100 -c:a libmp3lame -b:a 128k "$OUT"

echo "Saved ${LEN}s clip from ${START} -> $OUT"
