#!/usr/bin/env bash
# Rebuilds the DevTrackAcademy Learn trailer end to end.
#   ./build.sh                 full pipeline
#   SKIP_RECORD=1 ./build.sh   reuse clips/, only redo voice + mix
# Needs: node, ffmpeg, the repo's node_modules (playwright), and `npm i` in this folder (msedge-tts).
set -euo pipefail
cd "$(dirname "$0")"
ROOT=..

if [ -z "${SKIP_RECORD:-}" ]; then
  # 1. Bundle every content/interactives/<id> into one self-contained page (the app's own builder).
  (cd "$ROOT" && npx tsx --tsconfig tsconfig.json demo-output/build-interactives.ts)

  # 2. Servers: the app (for the live "pick a course" scene) and a static server for the scenes.
  if ! curl -sf -o /dev/null http://localhost:3100/; then
    (cd "$ROOT" && npx next dev -p 3100 > raw-next.log 2>&1 &)
    until curl -sf -o /dev/null http://localhost:3100/; do sleep 2; done
  fi
  if ! curl -sf -o /dev/null http://localhost:3300/scenes/01-hook.html; then
    (npx http-server . -p 3300 -s -c-1 &)
    until curl -sf -o /dev/null http://localhost:3300/scenes/01-hook.html; do sleep 1; done
  fi

  # 3. Playwright plays and records each scene → clips/<id>.mp4
  node record.mjs
fi

# 4. Narration → narration/*.txt + audio/*.wav (Edge neural voice, else Windows voice)
node tts.mjs

# 5. Music bed + crossfades + ducked narration → output/
node compose.mjs
