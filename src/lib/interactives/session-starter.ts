import type { WebFile } from "@/lib/labs/web-preview";

/**
 * Starter files for a new animation built for an interactive session (Studio →
 * Animations → "Start from the interactive-session starter"). Shows the bridge
 * v2 calls and the optional kit. The same files still work in an article:
 * outside a session the DTA.session calls do nothing.
 */
export const SESSION_STARTER_FILES: WebFile[] = [
  {
    path: "index.html",
    content: `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <!-- Optional session kit: tokens, feedback motion and primitives (window.DTAKit). -->
    <link rel="stylesheet" href="dta-kit.css" />
    <link rel="stylesheet" href="style.css" />
  </head>
  <body>
    <main class="dk-stage">
      <p class="dk-eyebrow">Make the bar reach the line</p>
      <div class="track" aria-hidden="true"><div id="bar" class="bar"></div><div class="target"></div></div>
      <div id="slider"></div>
      <div class="dk-row"><button id="check" class="dk-btn dk-primary">Check</button></div>
    </main>
    <script src="dta-kit.js"></script>
    <script type="module" src="script.js"></script>
  </body>
</html>
`,
  },
  {
    path: "style.css",
    content: `.track { position: relative; height: 56px; border: 3px solid var(--dk-ink); border-radius: 14px; background: var(--dk-paper); overflow: hidden; }
.bar { height: 100%; width: 20%; background: var(--dk-orange); border-right: 3px solid var(--dk-ink); transition: width 200ms var(--dk-ease); }
.target { position: absolute; top: 0; bottom: 0; left: 60%; width: 4px; background: var(--dk-ink); }
`,
  },
  {
    path: "script.js",
    content: `// Inside an interactive session (bridge v2):
//   DTA.session.attempt({ outcome, correct })  the player shows the feedback you wrote for that outcome in Studio
//   DTA.session.complete()                     the scene is done and Continue unlocks
//   DTA.session.progress(0..1)                 fills the scene's progress segment
//   DTA.session.save(state), DTA.session.onInit(fn)   resume where the learner left off
// Outside a session (in an article) these calls do nothing.
// DTAKit (dta-kit.js) is optional: slider, choices, dragToZones, sortable, stepper, celebrate, shake, announce…

const TARGET = 60;
const bar = document.getElementById("bar");
let value = 20;

const slider = DTAKit.slider("#slider", {
  label: "Width",
  min: 0,
  max: 100,
  value,
  format: (v) => v + "%",
  onInput: (v) => {
    value = v;
    bar.style.width = v + "%";
    DTA.session.progress(1 - Math.abs(TARGET - v) / 100);
    DTA.session.save({ value: v });
  },
});

// Restore the learner's last position when the session sends it.
DTA.session.onInit((session) => {
  if (session.state && typeof session.state.value === "number") slider.set(session.state.value);
});

// The player tells the scene when a hint is revealed; react visually if you like.
DTA.session.onHint(() => DTAKit.highlight(".target"));

document.getElementById("check").addEventListener("click", () => {
  const diff = value - TARGET;
  if (Math.abs(diff) <= 2) {
    DTAKit.celebrate(bar);
    DTA.session.attempt({ outcome: "correct", correct: true });
    DTA.session.complete();
  } else {
    DTAKit.shake(bar);
    // Outcome keys are yours to name; add feedback for each one in the session editor.
    DTA.session.attempt({ outcome: diff < 0 ? "too-short" : "too-long", correct: false });
  }
});
`,
  },
];
