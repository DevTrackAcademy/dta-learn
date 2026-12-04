# DevTrackAcademy Learn — platform trailer

An 81-second, 1920×1080 trailer that walks a learner through the platform:
pick a course → read → watch → play with an animation → build in a lab → get help → prove it.

| # | Scene | What's on screen | Source |
|---|---|---|---|
| 01 | Hook | "Watching isn't learning. **Doing** is." | HTML |
| 02 | Brand | Logo, tagline, the five content types | HTML |
| 03 | Pick a course | Home → Browse courses → System Design Foundations | **Live app** (`next dev`) |
| 04 | Read | Article: "API design that ages well" (table, code, callout) | HTML mock-up |
| 05 | Watch | Video block with chapters and captions | HTML mock-up |
| 06 | Play with it | Interactive session around `sd-request-path` | **Real interactive** |
| 07 | Montage | `sd-hash-ring`, `sd-load-balancer`, `git-branch-graph` driven by clicks | **Real interactives** |
| 08 | Build it | Terminal lab `gh-found-branches` with live checks | HTML mock-up |
| 09 | Coding lab | FizzBuzz, hidden tests pass on the server | HTML mock-up |
| 10 | Web lab | Profile card CSS edit + live preview + theme toggle | HTML mock-up |
| 11 | Glitch | AI tutor nudges a learner through a merge conflict | HTML mock-up |
| 12 | Prove it | Quiz → certificate with verify code | HTML mock-up |
| 13 | CTA | 3 courses · 31 labs · 25 animations · 33 quizzes → Start for free | HTML |

The scenes need a signed-in learner (lessons and labs), so they're mock-ups built from real course content and the
`design.md` tokens. The interactives are the real `content/interactives/*` pages, bundled with the app's own
`buildCodeDocument`.

## Files

- `scenes/*.html` — one page per scene; `_shared.js` is the timeline + fake cursor, `_shared.css` the brand tokens
- `scenes.json` — order, durations, narration
- `narration/*.txt` — narration text, one file per scene
- `record.mjs` → `clips/` · `tts.mjs` → `audio/` · `compose.mjs` → `output/`
- `build.sh` — runs the whole pipeline

## Output

- `output/trailer.mp4` — narrated, music ducked under the voice, −15 LUFS
- `output/trailer-music-only.mp4` — same cut with only the music, for autoplay feeds
- `output/trailer-poster.png` — thumbnail

## Rebuild

```bash
cd demo-output && npm i && ./build.sh
SKIP_RECORD=1 ./build.sh   # only voice + mix
node record.mjs 07         # re-record one scene, then: node compose.mjs
```

**Voice:** `tts.mjs` tries the Edge neural voice (`edgeVoice` in `scenes.json`) and falls back to the Windows voice.
To use a human or other recording, drop `audio/<scene-id>.wav` files in place and run `node compose.mjs`.
