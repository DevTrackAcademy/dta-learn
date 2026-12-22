# Linux Foundations: Course Build Pack

This pack has everything needed to build **Linux Foundations** on DevTrackAcademy Learn. It's written so an AI assistant (or you) can create each item in Studio or as content-as-code without guessing.

| File | Contents |
| --- | --- |
| `00-course-overview.md` | Course metadata, outline, parsing conventions, upload order, animation build rules, seed snippet, checklist |
| `01-meet-the-shell.md` … `08-bash-scripting.md` | One section each: **video script → article → interactive animation spec → lab YAML → quiz** |
| `09-capstone.md` | Capstone brief, seeded `disk-hog` challenge (with generator code), server-graded Bash compile lab |
| `labs/<slug>/lab.yaml` (in the zip) | The same lab YAML, extracted into the folder layout `npm run labs:ci` and `npm run seed` expect |

---

## 1. Course metadata

| Field | Value |
| --- | --- |
| `title` | Linux Foundations |
| `subtitle` | Learn the Linux command line in a real terminal, right in your browser. |
| `slug` | `linux-foundations` |
| `level` | `beginner` |
| `tags` | `linux`, `bash`, `cli`, `terminal` |
| `skills` | Linux command line, Filesystem navigation, File management, Redirection and pipes, Text processing, File permissions, Process management, Bash scripting |
| `estimated_hours` | 6 |
| `is_free` / `price_paise` | Your choice. If paid, item 1.1 is already marked `is_preview`. |
| `cover_image_url` | Upload in Studio. Keep the LEARN sub-brand style from `design.md`. Suggested motif: a terminal prompt `user@dta:~$` with a penguin-free, abstract file-tree graphic. |

### `description` (Markdown, paste as-is)

```markdown
Learn to work confidently in a **real Linux terminal**, right in your browser. No installs, no VMs, nothing to break.

Every section pairs a short video and article with a hands-on lab that checks your work automatically, then a quick quiz. You finish with an on-call capstone that's graded on our servers.

**What you'll do**

- Move around the Linux filesystem and understand absolute vs relative paths
- Create, copy, move, rename and delete files and folders, and edit files with `nano`
- Combine commands with redirection (`>`, `>>`, `2>`) and pipes (`|`)
- Answer questions about data with `grep`, `sort`, `uniq`, `cut` and `wc`
- Read and fix file permissions with `chmod`, `chown` and `sudo`
- Start, find and stop processes, and control your `PATH`
- Find, archive and restore files with `find` and `tar`
- Write your first Bash scripts with variables, arguments, loops and conditions

**Prerequisites:** none. You need a desktop browser (Chrome, Edge or Firefox). Labs don't run on phones.

**Certificate:** complete every required item to earn a verifiable certificate.
```

---

## 2. Outline and item settings

Item numbering (`1.1`, `1.2`…) is used across all files. Every item is `required: true` unless marked otherwise.

| # | Kind | Title | Summary (one line) | Min | Flags | Source |
| --- | --- | --- | --- | --- | --- | --- |
| **1** | | **Meet the shell** | | | | `01-meet-the-shell.md` |
| 1.1 | Article | What is the shell? | Terminals, shells, prompts and the anatomy of a command. | 12 | **preview** | |
| 1.2 | Lab | Lab: Tour the filesystem | Navigate with `pwd`, `ls` and `cd`, and find a hidden file. | 15 | | `linux-shell-tour` |
| 1.3 | Quiz | Quiz: Paths and navigation | 5 questions on paths, `cd` and `ls`. | 5 | pass 70 | |
| **2** | | **Files and folders** | | | | `02-files-and-folders.md` |
| 2.1 | Article | Create, copy, move, delete | Managing files from the command line, plus editing with nano. | 12 | | |
| 2.2 | Lab | Lab: Tidy up a messy folder | Build a project structure and clean up a folder. | 20 | | `linux-files` |
| 2.3 | Quiz | Quiz: Managing files | 5 questions on `cp`, `mv`, `rm` and `mkdir`. | 5 | pass 70 | |
| **3** | | **Redirection and pipes** | | | | `03-redirection-and-pipes.md` |
| 3.1 | Article | Streams, redirection and pipes | stdin, stdout, stderr, `>`, `>>`, `2>` and `\|`. | 12 | | |
| 3.2 | Lab | Lab: Plumbing practice | Save, append, capture errors and chain commands. | 15 | | `linux-pipes` |
| 3.3 | Quiz | Quiz: Redirection | 5 questions on `>`, `>>`, `2>` and pipes. | 5 | pass 70 | |
| **4** | | **Text processing** | | | | `04-text-processing.md` |
| 4.1 | Article | Slicing text with grep, sort, uniq and cut | Turn raw text into answers with small tools. | 14 | | |
| 4.2 | Lab | Lab: Shop orders report | Answer business questions from a CSV. | 20 | | `linux-text-tools` |
| 4.3 | Lab | Lab: Log detective | Your own seeded log files, graded on the server. | 20 | | `log-detective` (**existing**) |
| 4.4 | Quiz | Quiz: Text tools | 5 questions on grep, sort, uniq and cut. | 5 | pass 70 | |
| **5** | | **Permissions and users** | | | | `05-permissions.md` |
| 5.1 | Article | Who can do what: permissions | Read `rwx`, convert to octal, and use chmod, chown and sudo. | 14 | | |
| 5.2 | Lab | Lab: Fix the permissions | Make a script runnable and lock down secrets. | 20 | | `linux-permissions` |
| 5.3 | Quiz | Quiz: Permissions | 5 questions on modes, octal and sudo. | 5 | pass 70 | |
| **6** | | **Processes and environment** | | | | `06-processes-and-environment.md` |
| 6.1 | Article | Processes, signals and PATH | What's running, how to stop it, and how the shell finds commands. | 14 | | |
| 6.2 | Lab | Lab: Process control | Run a background job, stop it, and add a tool to PATH. | 20 | | `linux-processes` |
| 6.3 | Quiz | Quiz: Processes and PATH | 5 questions on ps, kill, export and PATH. | 5 | pass 70 | |
| **7** | | **Find, archive, install** | | | | `07-find-and-archive.md` |
| 7.1 | Article | Finding, packing and installing | `find`, `du`, `tar`, and how apt works. | 12 | | |
| 7.2 | Lab | Lab: Back it up | Find big files, archive reports and restore them. | 20 | | `linux-find-archive` |
| 7.3 | Quiz | Quiz: Find and tar | 5 questions on find, tar, du and apt. | 5 | pass 70 | |
| **8** | | **Bash scripting basics** | | | | `08-bash-scripting.md` |
| 8.1 | Article | Your first Bash scripts | Shebangs, variables, arguments, if, for and exit codes. | 16 | | |
| 8.2 | Lab | Lab: Write three scripts | greet.sh, count.sh and check-file.sh. | 25 | | `bash-first-scripts` |
| 8.3 | Quiz | Quiz: Bash basics | 5 questions on variables, loops and exit codes. | 5 | pass 70 | |
| **9** | | **Capstone: on-call shift** | | | | `09-capstone.md` |
| 9.1 | Article | Your on-call shift | The brief for the two capstone tasks. | 6 | | |
| 9.2 | Lab | Capstone: Find the disk hog | A seeded, server-verified investigation. | 20 | | `oncall-disk-hog` (**new generator**) |
| 9.3 | Lab | Capstone: Log summary script | A Bash script graded on hidden tests on the server. | 30 | | `bash-log-summary` |

**Total:** about 377 minutes, so `estimated_hours: 6`.

**Section descriptions** (the optional `description` on each section):

1. Open a terminal, read the prompt, and move around the filesystem.
2. Make, copy, move, rename and delete files and folders.
3. Send output where you want it, and chain commands together.
4. Answer real questions from text files with small, composable tools.
5. Read and change who can read, write and run your files.
6. See what's running, stop it, and control how the shell finds programs.
7. Find files by name and size, pack them into archives, and learn how software gets installed.
8. Turn commands you'd type into reusable scripts.
9. Put it all together on a simulated on-call shift.

### Verification mix (this matters for the certificate)

| Evidence | Items |
| --- | --- |
| `server` | 8 quizzes, 4.3 Log detective (`challenge.answer`), 9.2 Disk hog (`challenge.answer`), 9.3 Log summary (compile) |
| `client` | Terminal labs 1.2, 2.2, 3.2, 4.2, 5.2, 6.2, 7.2, 8.2 |
| `self` | Articles |

---

## 3. Conventions in the section files (read this before parsing)

### 3.1 Article blocks

Each article is an **ordered list of blocks**. A block starts with an HTML comment marker. Its body (if any) is the fenced block right after it.

| Marker | Block type | Body |
| --- | --- | --- |
| `<!-- BLOCK type=markdown -->` | `markdown` | A ` ````markdown ` fence (4 backticks). Put its contents in `data.md` **without** the outer fence. |
| `<!-- BLOCK type=code language=bash filename=greet.sh -->` | `code` | A normal ` ```lang ` fence. `filename` is optional. |
| `<!-- BLOCK type=callout tone=warning title="Heads up" -->` | `callout` | A ` ````markdown ` fence. Omit `title` to use the default. |
| `<!-- BLOCK type=video provider=youtube url=TODO title="..." -->` | `video` | No body. Replace `TODO` with the real URL once the video is recorded. |
| `<!-- BLOCK type=interactive slug=... width=wide aspect=16/9 title="..." caption="..." props={...} -->` | `interactive` | No body. `slug` is the animation's slug in Studio → Animations. In Markdown-loaded articles you can use `::interactive[slug]{"width":"wide","props":{...}}` instead. |

Rules carried over from the guide:

- Every code fence inside articles is tagged with a language (auto-detect is off).
- Articles use `##` and `###` only; the item title is the `h1`.
- Callout tones: `tip` = shortcut, `info` = context, `warning` = common mistake, `danger` = destructive command.

### 3.2 Labs

Each lab appears as:

```text
<!-- FILE labs/<slug>/lab.yaml -->
```yaml
...full lab.yaml...
```
```

Save it to that path (or paste it into Studio → Labs → Create new → terminal/coding). The folder name equals `metadata.slug`.

All terminal labs use `image: linux-git`. If your registered slug is different (for example `linux-git:2`), change that one line in every lab. The `webvm-debian` image is **not** recommended. It lacks `sudo`, `tree` and `jq`, and some checks here use `stat -c` and `pgrep`, which you should confirm exist in whichever image you pick.

### 3.3 Quizzes

Quizzes are YAML that mirrors the `SeedCourse` quiz shape:

```yaml
passScore: 70
maxAttempts: null      # unlimited
shuffleQuestions: true
showAnswers: true
questions:
  - type: single | multiple | text | code_output
    prompt: "Markdown"
    code: "..."          # code_output (and optionally others)
    codeLanguage: bash
    options: ["...", "..."]   # single / multiple
    correct: [1]              # 0-based option indexes. Confirm against the SeedCourse type before seeding
    accepted: ["..."]         # text / code_output
    caseSensitive: false
    explanation: "Markdown, shown after submitting"
```

### 3.4 Video scripts

Each section opens with a script for a **5–7 minute screen-recorded video** that's embedded as the article's second block. Each script has:

- **Audience snapshot:** what learners already know, what to cover most, what to skip, and how to explain it.
- **A timed script table:** time, what's on screen, and what to say.
- **Recording notes.**

Recording setup for every video: a terminal with a large font (at least 20 pt), a dark theme matching the LEARN brand, prompt `user@dta:~$`, a clean home folder, a 1920×1080 canvas, and the terminal on the left two thirds with a "key idea" card on the right third when the script calls for one. Upload to YouTube (unlisted is fine) or Bunny Stream, then paste the URL into the video block.

---

## 4. Interactive animation build rules (all 8 animations)

The animation specs live in each section file. Build every one in **Studio → Animations → Write in Studio (`code`)** using these shared rules:

- **Files:** `index.html`, `style.css` (or Tailwind), `main.js` (`type="module"`).
- **Packages:** `motion` (`13.x`) for transitions. Tick **Tailwind CSS** if you prefer utilities.
- **Kit:** link `dta-kit.css` and `dta-kit.js` for design tokens, `celebrate`, `shake`, `highlight`, `announce` and `dragToZones`.
- **Props:** read everything configurable from `DTA.props` and use `DTA.onProps(render)` so Studio edits show live. Put sensible `default_props` in `interactive.json`.
- **Session-ready:** call `DTA.session.attempt({ outcome, correct })` and `DTA.session.complete()` where the spec lists outcomes. Outside a session these calls do nothing, so the same animation works in the article and in a future interactive session.
- **Look:** a dark terminal panel (monospace, at least 15px) next to a light "visual" panel. Use one accent colour for "active" and the kit's success and error tokens for results. Match `design.md`.
- **Accessibility:** everything works with the keyboard (Tab, Enter, arrow keys), there's an `aria-live` region announcing each state change, and `prefers-reduced-motion` swaps motion for instant state changes.
- **Size:** each spec gives a suggested aspect. Content must fit 288px height minimum on phones; stack panels vertically under 640px wide.
- **No network** beyond esm.sh and kit files. All data comes from props.
- **Reset button** in every animation; never trap the learner in a finished state.

---

## 5. Upload order (for the AI uploader)

1. **Labs first.** Save every `labs/<slug>/lab.yaml` file. Run `npm run labs:ci`. Fix anything red.
2. **Add the `disk-hog` generator** (code in `09-capstone.md`) to `src/lib/labs/challenges.ts` and redeploy before seeding `oncall-disk-hog`.
3. **Add the `bash` compile language** (see `09-capstone.md` §4) in Studio → Settings, or switch that lab to the `multi` fallback shown there.
4. `npm run seed` to load the labs.
5. **Build the 8 animations** in Studio → Animations from the specs. Publish each one.
6. **Create the course** (Studio → Courses → New course) with the metadata in §1.
7. **Create the sections and items** in the order in §2, with the titles, summaries, minutes and flags shown.
8. **Fill each article** block by block from its section file. Leave the video URL as a placeholder until recorded (or temporarily delete that block).
9. **Fill each quiz** from its YAML.
10. **Attach labs** to lab items with the lab picker.
11. Run the pre-publish checklist (§7), then **Publish**.

---

## 6. Content-as-code skeleton (`content/courses.ts`)

If you'd rather seed the whole course, use this shape. Fill `blocks` and `questions` from the section files.

```ts
{
  slug: "linux-foundations",
  title: "Linux Foundations",
  subtitle: "Learn the Linux command line in a real terminal, right in your browser.",
  description: `...description from §1...`,
  level: "beginner",
  tags: ["linux", "bash", "cli", "terminal"],
  skills: ["Linux command line", "Filesystem navigation", "File management", "Redirection and pipes",
           "Text processing", "File permissions", "Process management", "Bash scripting"],
  hours: 6,
  isFree: true,
  sections: [
    {
      title: "Meet the shell",
      description: "Open a terminal, read the prompt, and move around the filesystem.",
      items: [
        { kind: "article", title: "What is the shell?", preview: true, minutes: 12, blocks: [/* 01 §2 */] },
        { kind: "lab", title: "Lab: Tour the filesystem", lab: "linux-shell-tour", minutes: 15 },
        { kind: "quiz", title: "Quiz: Paths and navigation", passScore: 70, questions: [/* 01 §5 */] },
      ],
    },
    // ...sections 2–9 follow the table in §2
  ],
}
```

---

## 7. Pre-publish checklist (course-specific)

- [ ] `npm run labs:ci` passes for all 10 labs (fail-before and pass-after on every graded step).
- [ ] Opened each terminal lab in the app on `linux-git`: every `cmds` button works, `stat -c`, `pgrep` and `tree` exist, and each check finishes in under 10 s.
- [ ] Ran 6.2's PATH check (`bash -ic hello`) in the real VM. If it's flaky, delete that single check (see the note in `06`).
- [ ] `disk-hog` generator is deployed and 9.2 produces different files for two different test accounts.
- [ ] 9.3 starter fails and the solution passes on Judge0.
- [ ] Every article: video URL filled in, code fences tagged, images have alt text, interactive blocks pick the published animation.
- [ ] 1.1 is `is_preview`. All other items are required.
- [ ] Completed the course end to end with a test account and verified the certificate at `/verify/...`.
