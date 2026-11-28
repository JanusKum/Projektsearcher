#!/bin/sh
# Rebuild the film in one command: sh build.sh   (voices/ holds the vidIQ narration, downloaded once)
set -e
LIB=${LIB:-/root/lemo-opuscar}; export LIB
HERE=$(cd "$(dirname "$0")" && pwd); PY="$LIB/.venv/bin/python"
cd "$LIB"
node core/render/events.mjs "$HERE"
"$PY" "$HERE/mix.py"
node core/render/video.mjs "$HERE" --fps 24 --workers 3 --size 1080x1920 --out "$HERE/out/video.mp4"
sh "$HERE/mux6.sh" "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/out/full.mp4"
ffmpeg -y -loglevel error -i "$HERE/out/full.mp4" -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p -c:a copy -movflags +faststart "$HERE/tarnkappe.mp4"
"$PY" core/render/srt.py "$HERE/cues.json" "$HERE/subtitles_de.srt"
ffmpeg -y -loglevel error -ss 16.5 -i "$HERE/tarnkappe.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
