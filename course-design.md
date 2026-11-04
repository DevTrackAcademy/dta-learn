# Course Design Guide

How to design a course for DevTrackAcademy Learn, build it, and get it into the **Courses** catalog.

Everything here is taken from the code. When this guide and the code disagree, the code wins. The files that matter most are:

| What | Source of truth |
| --- | --- |
| Article block types | [src/lib/blocks/schema.ts](src/lib/blocks/schema.ts) |
| Lab spec (all three runtimes, every check type) | [src/lib/labs/spec.ts](src/lib/labs/spec.ts) |
| How terminal checks become bash | [src/lib/labs/terminal-checks.ts](src/lib/labs/terminal-checks.ts) |
| How web checks run in the preview | [src/lib/labs/web-preview.ts](src/lib/labs/web-preview.ts) |
| Seeded challenges | [src/lib/labs/challenges.ts](src/lib/labs/challenges.ts) |
| Demo courses written as code | [content/courses.ts](content/courses.ts) |
| Reference labs | [labs/](labs/) |
| Seed and Lab CI scripts | [scripts/seed.ts](scripts/seed.ts), [scripts/lab-ci.ts](scripts/lab-ci.ts) |

---

## 1. The building blocks of a course

A course is a tree:

```
Course
 └─ Section (ordered)
     └─ Item (ordered) ── one of: Article | Lab | Quiz
```

### 1.1 Course

| Field | Notes |
| --- | --- |
| `title`, `subtitle` | The subtitle shows on the course card and at the top of the course page. |
| `slug` | URL: `/courses/<slug>`. It must be unique. |
| `description` | Markdown. Shown on the course landing page. Use a "What you'll do" bullet list. |
| `cover_image_url` | Upload it in Studio (stored in S3 under `public/`). |
| `level` | `beginner` \| `intermediate` \| `advanced` |
| `tags` | Lowercased. Used for catalog filtering. |
| `skills` | Shown on the course page **and printed on the certificate**. |
| `estimated_hours` | Shown on the card and the certificate. |
| `is_free` / `price_paise` | Paid courses need an entitlement (purchase, subscription or admin grant). The price is entered in rupees in Studio and stored in paise (₹499 = `49900`). |
| `status` | `draft` → `published` → `archived`. Learners only see `published` courses. You can't publish a course with no items, and you can't delete a published course. |

### 1.2 Section

A section has a `title`, an optional `description` and a `position`. Sections are chapters. Learners see them as groups in the left sidebar of the player.

### 1.3 Item (applies to all three kinds)

| Field | Effect |
| --- | --- |
| `title`, `summary` | The summary is the one line shown under the title. |
| `estimated_minutes` | Shown in the outline. Articles also get an auto-computed reading time (words ÷ 200). |
| `required` | Only **required** items count toward course completion and the certificate. |
| `is_preview` | A **free preview** item can be opened by any signed-in user, even without access to a paid course. Make the first article of a paid course a preview. |
| `lab_id` | Lab items only: the lab the item points to. |

### 1.4 How completion works

| Item | Completed when | Evidence recorded |
| --- | --- | --- |
| Article | The learner clicks **Mark complete** | `self` |
| Quiz | Score ≥ the quiz's pass score (default 70) | `server` |
| Compile lab | Every step that has checks passes on Judge0 | `server` |
| Terminal lab | Every graded step passes in the browser VM | `client` (a `challenge.answer` step is verified on the server) |
| Web lab | Every graded step passes in the sandboxed preview | `client` |

When **every required item** is complete, the learner gets a **certificate** with a public page at `/verify/DTA-XXXX-XXXX-X`. The certificate stores the course title, skills, hours and how many items were server-verified versus self- or client-verified. **Server-verified items make a certificate more credible**, so put at least one compile lab or seeded challenge in every course you want to certify.

> A lab step with **no checks** is not graded. Use check-less steps for "look around" or warm-up steps.

---

## 2. External things you can add

### 2.1 Media inside articles

| Kind | Block | Source |
| --- | --- | --- |
| Images | `image` | Uploaded to S3 `public/` from Studio, or **any public image URL**. Include `alt` text. `caption` is optional. |
| YouTube | `video`, `provider: youtube` | Paste a normal watch URL or a `youtu.be` link. It's embedded through `youtube-nocookie.com`. |
| Vimeo | `video`, `provider: vimeo` | Paste the Vimeo URL. It's converted to `player.vimeo.com/video/<id>`. |
| Bunny Stream | `video`, `provider: bunny` | Paste the `https://iframe.mediadelivery.net/embed/<lib>/<id>` URL. It must be `https`. |
| Your own video | `video`, `provider: file` | Upload an MP4 or WebM to S3. It plays in a native `<video>` player. |
| Downloads (PDFs, zips, datasets, starter code) | `file` | Uploaded as **private**. It's served through `/api/files/download` only after an access check, so only learners with access can download it. |
| Links | inside Markdown | External `http(s)` links open in a new tab automatically. |

**Upload limits** ([src/lib/s3.ts](src/lib/s3.ts)): 100 MB per file. Allowed types are images (png, jpg, gif, webp, svg, avif), video (mp4, webm), `pdf`, `zip`, `gzip`, `tar`, `json`, and text (`txt`, `md`, `csv`). Only instructors and admins can upload. The **Studio → Media** page lists everything that has been uploaded.

### 2.2 External services behind labs

| Service | Used for | Set up in |
| --- | --- | --- |
| **Judge0** (RapidAPI or self-hosted) | Running coding (compile) labs | `.env`: `JUDGE0_URL`, `JUDGE0_API_KEY`. Then **Studio → Settings → Fetch languages from Judge0** |
| **CheerpX** (Leaning Technologies) | The in-browser Debian VM for terminal labs | Loaded from their CDN. Keep the "Powered by CheerpX" credit (licence terms are in README §5) |
| **Sandbox disk image** (`.ext2` on S3/R2 + CloudFront, or the public WebVM image) | The Linux file system inside terminal labs | **Studio → Settings → Sandbox images** |
| **xAI Grok** ("Glitch" AI tutor) | An Ask Glitch button on articles and labs (not on quizzes) | `XAI_API_KEY`, then **Studio → Settings → AI tutor** |
| **Razorpay** | Selling single courses and the All-Access subscription | README §8 |

### 2.3 What you cannot add (yet)

- **Raw HTML or `<script>` in articles.** Markdown escapes raw HTML on purpose. To show something interactive, add an **interactive animation** block (§8.4) or build a **web lab**.
- **Arbitrary iframes.** The only iframes are the three video providers and interactive bundles (§8.4), which run sandboxed.
- **Internet access inside labs.** Terminal VMs use `network: none`, Judge0 runs with `enable_network: false`, and the web-lab preview blocks navigation to other websites. Ship every file a lab needs inside the lab (`init`, `files`, or `prelude`).
- **Coupons, invoices, signed video tokens.** These are listed as "not built yet" in README §12.

---

## 3. How course content renders

### 3.1 Where learners see it

| Route | What it shows |
| --- | --- |
| `/courses` | The catalog: course cards (cover, title, subtitle, level, hours, price) for published courses |
| `/courses/<slug>` | The landing page: description (Markdown), skills, the section and item outline, and Enroll, Buy or Subscribe |
| `/learn/<slug>/<itemId>` | The player: sidebar outline with progress, plus the item itself |
| `/labs/terminal/<attemptId>` | Terminal labs only. It opens as its **own full page** because it needs cross-origin-isolation headers |
| `/dashboard` | The learner's courses, progress and certificates |

### 3.2 Article rendering

An article is an **ordered array of typed blocks**: `{ id, type, v, data }`. The array is stored as JSON in `articles.blocks`. [block-renderer.tsx](src/components/blocks/block-renderer.tsx) renders each block in order, with even vertical spacing.

| Block | `data` fields | How it renders |
| --- | --- | --- |
| `markdown` | `md` | GitHub-flavoured Markdown: headings, lists, **tables**, task lists, strikethrough and fenced code. Raw HTML is escaped. |
| `code` | `language`, `code`, optional `filename` | A syntax-highlighted block. With a `filename`, a file tab sits on top, so it looks like a real file. |
| `callout` | `tone` (`info` \| `tip` \| `warning` \| `danger`), optional `title`, `md` | A coloured box with an icon. The default titles are "Note", "Tip", "Heads up" and "Careful". |
| `image` | `url`, `alt`, optional `caption` | Full width, lazy-loaded, with a bordered frame and the caption centred underneath. |
| `video` | `provider`, `url`, optional `title` | A 16:9 iframe player (or `<video>` for `file`). A link that can't be embedded shows an error line. |
| `file` | `key`, `name`, optional `size` and `description` | A download card. The link goes through the access check. |
| `interactive` | `source` (`component` \| `bundle`), `widget` or `url`, `props`, `width` (`prose` \| `wide` \| `full`), optional `aspect`, `height`, `title`, `caption` | A custom-built animation the learner can play with. See §8.4. |

**Markdown tips**

- **Always tag code fences with a language** (` ```bash `, ` ```python `). Language auto-detection is turned off, so an untagged fence is not highlighted.
- Use `##` and `###` for headings inside an article. The item title is already the page's `h1`.
- Inline code (`` `cmd` ``), bold text and tables do most of the teaching work. Keep paragraphs short.
- The same Markdown renderer is used for course descriptions, lab step instructions, quiz prompts and quiz options. You can use backticks and bold in all of them.

### 3.3 Quiz rendering

[quiz-player.tsx](src/components/learn/quiz-player.tsx) shows each question with its prompt (Markdown), an optional **code block** (`code` + `code_language`), and an input:

| Type | Learner input | Graded by |
| --- | --- | --- |
| `single` | Radio buttons | Exact option id |
| `multiple` | Checkboxes | The exact set of correct options |
| `text` | A short text box | Matches any string in `accepted`. Case-insensitive unless `caseSensitive: true` |
| `code_output` | "What does this print?" text box | Same as `text`. Pair it with `code` |

Quiz settings: `pass_score` (0–100), `max_attempts` (blank means unlimited), `shuffle_questions`, and `show_answers` (show explanations after submitting). **Answer keys stay on the server.** They're in a table that has no browser read access.

### 3.4 Lab rendering

There's one renderer per runtime. Section 4 covers each one.

---

## 4. The three lab types

Every lab is **data**: a versioned `lab.yaml` that follows `apiVersion: labs/v1`. Each lab has `metadata`, `runtime`, `steps` (each with `instructions`, `checks`, `hints` and an optional `solution`), plus runtime-specific fields. Saving a lab in Studio publishes a new **immutable version**. Attempts that are already running stay on the version they started with, and you can roll back.

| | **Terminal** | **Compile (coding)** | **Web** |
| --- | --- | --- | --- |
| `runtime.type` | `terminal` | `compile` | `web` |
| Learner sees | A real Debian shell (xterm) plus a file manager, a steps panel with **Run** buttons per command, and a cheat sheet | A Monaco editor plus a stdin box, **Run** and **Check** buttons, an output pane and a test-case list | A file tree plus Monaco plus a **live preview** iframe with a console, page switcher and phone/tablet widths |
| Runs where | **In the learner's browser** (CheerpX emulates x86 in WebAssembly) | **On the server**: Judge0, a sandboxed container | **In the learner's browser**: a sandboxed `srcdoc` iframe |
| Checks run | As bash scripts inside the VM | On Judge0, then compared on the server | As JS inside a fresh hidden copy of the page |
| Trust level | Client (except `challenge.answer` → server) | **Server** | Client |
| Good for | Linux, Bash, Git, text processing, SQLite CLI, Python and C scripts, file permissions | Algorithms and DS, interview problems, any language, SQL queries | HTML, CSS, DOM, JS events, multi-page sites, responsive layouts |
| Needs | A sandbox image registered. Desktop Chrome, Edge or Firefox (WebAssembly, SharedArrayBuffer, IndexedDB) | Judge0 configured and the language enabled | Nothing |
| Layout | `ui.layout: terminal` | `ui.layout: editor-output` | `ui.layout: editor-preview` |

### 4.1 Terminal labs: how they work

1. The learner clicks **Start lab**. A new page `/labs/terminal/<attemptId>` opens with COOP/COEP headers.
2. CheerpX boots the disk image in the tab and shows a boot overlay. The first boot streams the disk; later boots come from the IndexedDB cache.
3. The `init` entries run **hidden**, in order: `run:` scripts with `cd $HOME` first, and `file:` entries written through the file bridge. For `challenge.answer` steps, the server generates the learner's personal files from a seed and writes them in too.
4. A shell rc runs: coloured prompt, `ls` and `grep` aliases, a git identity, `cd` to `ui.cwd`, your `shell.rc`, and history saving if needed.
5. The learner works through the steps. A **Run** button next to each entry in `cmds` types that command into the terminal.
6. **Check** compiles each check to a bash script, runs it through a hidden exec channel with a 10-second timeout, and treats exit code 0 as a pass.
7. A `challenge.answer` step shows a form. The server recomputes the answer from the attempt's seed and compares it, so a classmate's answer won't work.
8. Hints are tiered: each click reveals the next one and is logged for "hardest step" analytics.
9. The sandbox is thrown away when the learner stops. They can't break anything.

**What's in the VM:** it depends on the image. The production image ([images/linux-git/Dockerfile](images/linux-git/Dockerfile), Debian 12 i386) has bash, coreutils, grep, sed, gawk, less, man, **git**, nano, vim-tiny, tree, tmux, curl, wget, jq, **python3**, **sqlite3**, **gcc**, make, zip, tar, and `sudo` without a password. The user is `user` (uid 1000) with home `/home/user`. The default evaluation image is `webvm-debian` (Debian buster). It's older, so use `git checkout -b`, not `git switch`, and don't use `git init -b`. Check a tool exists before you rely on it.

### 4.2 Compile labs: how they work

1. The learner edits `files` in Monaco. Files with `editable: false` are read-only.
2. **Run** (Ctrl/Cmd+Enter) sends the code plus the stdin box to `/api/labs/attempts/:id/run`. The server checks auth and entitlement, applies rate limits, enforces a 64 KiB cap on code and stdin, prepends the hidden `runtime.prelude`, sends it to Judge0 with networking off, and returns the output. Identical runs are cached for 10 minutes.
3. **Check** (Ctrl/Cmd+Shift+Enter) runs **every case** of the step's checks on the server. Visible cases show their input and expected output. **Hidden cases only show pass or fail.** The verdict is saved before it's returned.
4. A step passes when all its checks pass. The lab completes when every graded step passes.
5. Output is compared using `compare` options (see §5.2).

**Languages** (`runtime.language` is a slug in the `compile_languages` table; turn them on or off and fix ids in Studio → Settings):

| Slug | Language | Main file |
| --- | --- | --- |
| `python3` | Python 3 | `main.py` |
| `javascript` | Node.js | `main.js` |
| `typescript` | TypeScript | `main.ts` |
| `java` | Java | `Main.java` |
| `c` / `cpp` | GCC | `main.c` / `main.cpp` |
| `go` | Go | `main.go` |
| `rust` | Rust | `main.rs` |
| `csharp` | C# (Mono) | `Main.cs` |
| `kotlin` | Kotlin | `Main.kt` |
| `sqlite` | SQL (SQLite) | `query.sql` |
| `multi` | Multi-file program (your own `compile` and `run` bash) | any |

Limits (per lab, capped by the schema): `cpuSeconds` ≤ 15, `wallSeconds` ≤ 20, `memoryMiB` ≤ 256, `maxProcesses` ≤ 128, `maxOutputKiB` ≤ 1024.

### 4.3 Web labs: how they work

1. The learner's files (`.html`, `.css`, `.js`, plus `.json`, `.svg`, `.txt` and `.md` assets) are shown in a file tree. If `ui.allowNewFiles` is on, they can add their own `.html`, `.css` and `.js` files.
2. The preview **bundles** the current page into one document. `<link rel=stylesheet>` and `<script src>` are inlined, and local images and assets become `data:` URLs. The page runs in `<iframe sandbox="allow-scripts allow-forms allow-modals">` **without** `allow-same-origin`, so learner code can't touch the app.
3. The preview re-renders a moment after the learner stops typing. `console.*` calls and uncaught errors (with `file:line`) show in the console. Clicking a local link switches pages. External links and form submissions are blocked, with a note in the console.
4. **Check** loads a **fresh, hidden** copy of each page a check needs and runs the checks in order. Checks in the same step share that page, so a `js.assert` sees what earlier checks did.
5. `file.exists` and `file.contains` checks read the source files directly. They don't need a page.

---

## 5. How to design each type of lab

### 5.1 Principles for every lab

- **One step = one idea = one observable result.** A step should finish in 1–5 minutes. Five to seven steps is a good lab.
- **Start with a check-less "look around" step** that has `cmds` Run buttons (terminal) or "press Run and read the output" (compile).
- **Write `fail:` messages that teach.** Say what's missing *and* which command shows it. Example: "No branch named feature/login yet. Run `git branch` to list branches."
- **Write two or three hints per step, from vague to almost-the-answer.** The last hint can be the command itself.
- **Always write a `solution`.** Lab CI uses it to prove that every step **fails before** the solution and **passes after** it. A check that passes on an untouched sandbox is a bug.
- **Give checks a `title`** whenever the auto-generated label would be unclear. Learners see it in the steps panel.
- **Think about the AI tutor.** Glitch sees the instructions, the visible examples, check titles and the hints the learner has revealed. It never sees solutions, hidden tests or challenge answers. Clear instructions mean better tutoring.
- **Keep `metadata.slug` permanent.** You can't change the slug or `runtime.type` after creating a lab. Create a new lab to switch runtimes.

### 5.2 Designing a terminal lab

**Skeleton**

```yaml
apiVersion: labs/v1
kind: Lab
metadata:
  slug: my-terminal-lab            # kebab-case; must equal the folder name in labs/
  title: My terminal lab
  description: One paragraph shown on the lab card.
  tags: [linux]
  difficulty: beginner              # beginner | intermediate | advanced
  estimatedMinutes: 15
runtime:
  type: terminal
  image: webvm-debian               # sandbox_images slug, optionally slug:version
  limits: { idleTimeoutMinutes: 30 } # 0–240
shell:
  rc: "export EDITOR=nano"          # optional extra lines for the shell rc
  history: false                    # set true (or use shell.ran) to record history
init:                               # hidden setup, runs once the VM exists
  - run: |
      mkdir -p ~/project
      printf 'a\nb\n' > ~/project/data.txt
  - file: ~/project/config.ini      # or write a file directly
    content: |
      [app]
      debug = false
    mode: "644"
ui:
  cwd: /home/user/project           # where the prompt starts
  cheatsheet:                       # optional side panel
    - title: Inspect
      items:
        - { cmd: ls -la, desc: "List everything" }
steps:
  - id: explore                     # unique; letters, digits, - and _
    title: Look around
    instructions: |
      Markdown. Tell them what to do and why.
    cmds: [ls -la, cat data.txt]    # Run buttons
  - id: make-dir
    title: Create a projects folder
    instructions: Create **~/project/out**.
    checks:
      - type: dir.exists
        path: ~/project/out
        fail: "No ~/project/out yet. Use mkdir."
    hints: ["`mkdir <name>` makes a folder.", "`mkdir ~/project/out`"]
    solution: mkdir -p ~/project/out
```

**Terminal check reference.** Paths can start with `~`. Every check also takes optional `id`, `title` and `fail`.

| Check | Fields | Passes when |
| --- | --- | --- |
| `file.exists` | `path` | It's a regular file |
| `dir.exists` | `path` | It's a directory |
| `file.contains` | `path`, `pattern`, `fixed` | `grep -E` (or `-F` if `fixed: true`) matches a line |
| `file.equals` | `path`, `content` | The content is exactly equal (trailing newlines are ignored) |
| `file.mode` | `path`, `mode` (`"+x"` or octal like `"755"`) | The file is executable / has that exact mode |
| `git.branch_exists` | `repo`, `branch` | `refs/heads/<branch>` exists |
| `git.current_branch` | `repo`, `branch` | HEAD is on that branch |
| `git.commit_count` | `repo`, `ref` (HEAD), `base`, `min`, `max` | The commit count in `base..ref` is within range (default: ≥ 1) |
| `git.commit_message_matches` | `repo`, `ref`, `pattern` | The latest message matches the regex |
| `git.merged` | `repo`, `branch`, `into` (main) | `branch` is an ancestor of `into` |
| `git.no_conflict_markers` | `repo` | No `<<<<<<<`, `=======` or `>>>>>>>` lines are left |
| `git.clean_worktree` | `repo` | `git status --porcelain` is empty |
| `git.remote_has` | `repo`, `remote` (origin), `branch` | The remote has that branch |
| `command.exit_code` | `run`, `code` (0) | Running `run` from `$HOME` exits with `code` |
| `command.output_matches` | `run`, `pattern` | The output (stdout and stderr) matches the regex |
| `process.running` | `name` | `pgrep -f name` finds it |
| `sql.result_equals` | `db`, `query`, `expected` | `sqlite3` output equals `expected` (rows like `a\|b`) |
| `sql.row_count` | `db`, `table`, `equals` / `min` | `COUNT(*)` matches |
| `shell.ran` | `pattern` | The bash history contains a matching command (turns history on automatically) |
| `script.custom` | `script` | Your bash exits 0, **or** its last line prints `{"passed": true/false, "message": "..."}` |
| `challenge.answer` | `generator` | **Server-verified.** The learner's submitted answer matches the seed's answer |

**Terminal design tips**

- **Check the result, not the keystrokes.** Prefer `file.equals` or `git.merged` over `shell.ran`. Learners find many valid ways to do things.
- For "does it work?" checks, run the learner's artifact: `command.output_matches` with `run: ~/project/hello.sh`.
- Remember that `init` runs again for every new attempt, so make it **idempotent** (`rm -rf` first, `[ -f x ] || ...`). See [labs/git-branches-101/lab.yaml](labs/git-branches-101/lab.yaml).
- To simulate GitHub without internet, use a local bare repo: `git init --bare ~/remote.git`, then `git remote add origin ~/remote.git`.
- A step passes only when **all** its checks pass. Combine "branch exists" with "is current branch".
- Every binary you call costs startup time in an emulated CPU. Keep checks to plain coreutils, git and grep.

**Seeded challenges (`challenge.answer`)**

These are the strongest terminal assessment: every learner gets different data, and the server grades the answer. The built-in generators are `failed-logins` (count failed SSH logins for one user in `~/logs/auth.log`) and `top-ip` (the busiest IP in `~/logs/access.log`). See [labs/log-detective/lab.yaml](labs/log-detective/lab.yaml).

To add a generator, write a pure function in [src/lib/labs/challenges.ts](src/lib/labs/challenges.ts) that takes the seeded `rand()` and returns `{ prompt, files, answer, answerHint }`. Add it to `generators` and redeploy. Studio rejects any generator name it doesn't recognise.

### 5.3 Designing a compile (coding) lab

**Skeleton**

```yaml
apiVersion: labs/v1
kind: Lab
metadata:
  slug: py-reverse-words
  title: Reverse the words
  tags: [python, strings]
  difficulty: beginner
  estimatedMinutes: 10
runtime:
  type: compile
  language: python3
  limits: { cpuSeconds: 2, wallSeconds: 5, memoryMiB: 256 }
  # prelude: hidden code prepended to the main file on every run (e.g. SQL tables)
files:
  - path: main.py
    main: true                      # exactly one main file (the first file by default)
    content: |
      line = input()
      # print the words in reverse order
  - path: helpers.py                # extra files are fine
    editable: false                 # read-only for the learner
    content: "..."
ui:
  layout: editor-output
steps:
  - id: reverse
    title: Print the words in reverse order
    instructions: |
      **Input:** one line of words. **Output:** the same words, last first.
    checks:
      - type: program.io
        compare: { trim: lines, ordered: true, caseSensitive: true }
        cases:
          - { name: sample,  stdin: "a b c\n", stdout: "c b a\n" }
          - { name: single,  stdin: "x\n",     stdout: "x\n", hidden: true }
          - { name: spaces,  stdin: "  a  b \n", stdout: "b a\n", hidden: true }
    hints:
      - "`line.split()` ignores extra spaces."
      - "`' '.join(reversed(words))`"
solution:                           # never sent to learners
  main.py: |
    print(" ".join(reversed(input().split())))
```

**Compile checks**

| Check | Use for | Fields |
| --- | --- | --- |
| `program.io` | Any language: feed stdin and compare stdout | `cases[]` (`name`, `stdin`, `stdout`, optional `args`, `hidden`), `compare`, optional `prelude` |
| `sql.result_equals` | `language: sqlite`: run the query against a fixture | Same fields. The `prelude` holds `CREATE TABLE` / `INSERT` |

`compare` options: `trim` (`none` \| `lines` \| `all`, default `lines`, which ignores trailing spaces on each line), `ordered` (set it to false when output order doesn't matter), `caseSensitive`, and `floatTolerance` (e.g. `0.000001` for numeric answers).

**Compile design tips**

- **Write the I/O code for the learner** and leave a function to fill in, as in [labs/python-two-sum/lab.yaml](labs/python-two-sum/lab.yaml). It removes parsing mistakes and keeps the focus on the concept.
- Show **one or two visible cases** to set the format. Add **hidden** cases for edge cases: empty input, one element, negatives, duplicates, the biggest input. Hidden cases are what make a pass meaningful.
- **Design against hard-coding:** if the visible output could be printed literally, add a hidden case with different data.
- For **SQL**, put the dataset in `runtime.prelude` (learners never see it). Add a second check with a **different hidden `prelude`** so a query that hard-codes names fails. See [labs/sql-select-basics/lab.yaml](labs/sql-select-basics/lab.yaml).
- For performance problems, use a large hidden input and a tight `cpuSeconds`, so O(n²) times out and O(n) passes.
- If different steps need different reference code, give each step its own `solution:` map. Otherwise the lab-level `solution` is used.
- **Multi-file builds** (Makefiles, several Java classes, tests): set `language: multi` and `runtime.multiFile: { compile: "gcc *.c -o app", run: "./app" }`. All files are zipped and sent to Judge0.
- Lab CI checks that the **starter code fails** at least one case and the **solution passes** every case (when `JUDGE0_URL` is set).

### 5.4 Designing a web lab

**Skeleton**

```yaml
apiVersion: labs/v1
kind: Lab
metadata:
  slug: web-todo-list
  title: Build a to-do list
  tags: [html, css, javascript]
  difficulty: beginner
  estimatedMinutes: 25
runtime:
  type: web
  entry: index.html                 # must be one of the files
files:
  - path: index.html
    content: |
      <!doctype html>
      <html lang="en">
        <head><meta charset="utf-8" /><link rel="stylesheet" href="styles.css" /></head>
        <body>
          <input id="new" /><button id="add">Add</button>
          <ul id="list"></ul>
          <script src="app.js"></script>
        </body>
      </html>
  - path: styles.css
    content: ""
  - path: app.js
    content: "// Step 2: add items to #list"
  - path: README.md
    editable: false
    content: "# To-do lab"
ui:
  layout: editor-preview
  allowNewFiles: true
steps:
  - id: add
    title: Add items
    instructions: Clicking **#add** appends the input's text as an `<li>` to **#list**.
    checks:
      - type: js.assert
        title: Adding two items creates two <li>
        script: |
          type("#new", "milk"); click("#add");
          type("#new", "eggs"); click("#add");
          await sleep(20);
          return $$("#list li").length === 2 || "Expected 2 items in #list";
    hints: ["`document.createElement('li')`, then `list.append(li)`"]
solution:
  app.js: |
    document.querySelector("#add").addEventListener("click", () => {
      const li = document.createElement("li");
      li.textContent = document.querySelector("#new").value;
      document.querySelector("#list").append(li);
    });
```

**Web check reference.** DOM, CSS, console and JS checks take an optional `page:` (default: `runtime.entry`).

| Check | Fields | Passes when |
| --- | --- | --- |
| `dom.exists` | `selector` | Something matches |
| `dom.count` | `selector`, `equals` / `min` / `max` (at least one) | The match count is in range |
| `dom.text` | `selector`, `equals` or `pattern` (+`flags`), or neither | The text matches. With neither field, the element just has to be non-empty |
| `dom.attribute` | `selector`, `name`, `equals` / `pattern` | The attribute exists and matches |
| `css.property` | `selector`, `property`, `equals` | The **computed** value matches, so `red`, `#f00` and `rgb(255,0,0)` are all equal. Use longhands such as `padding-top`, not `padding` |
| `console.logged` | `pattern`, `flags` | Something logged so far matches |
| `js.assert` | `script` | Your async function body returns `true`. If it returns a string or throws, that's the failure message. Times out after 3 s |
| `file.exists` | `path` | The learner created the file |
| `file.contains` | `path`, `pattern`, `fixed`, `flags` | The source text matches (good for "has a `body.dark` rule") |

Helpers available inside `js.assert`: `$`, `$$`, `click(sel)`, `type(sel, text)` (fires `input` and `change`), `text(sel)`, `style(sel, prop)`, `sleep(ms)`, `logs` (an array of console lines).

**Web design tips**

- Build up layer by layer: **structure (dom.\*) → style (css.property) → behaviour (js.assert)**. That's how [labs/web-profile-card/lab.yaml](labs/web-profile-card/lab.yaml) is built.
- **Give learners the ids and classes** in the starter HTML or the instructions. Checks can only find what's named.
- Test **behaviour**, not implementation: click and then assert the DOM. Don't grep for `addEventListener`.
- For toggles, assert the start state, one click and a second click, so "always on" doesn't pass.
- Multi-page sites: use `file.exists` for the new page, then DOM checks with `page: contact.html`.
- `localStorage` works but is per-preview and in-memory. Each check run starts with a fresh page, so don't design checks that rely on state persisting between runs.
- Lab CI only runs **file** checks for web labs. **Open the lab in the app and run every DOM check yourself** before publishing.

### 5.5 Choosing the right lab type

| You want to teach... | Use |
| --- | --- |
| Shell commands, Git workflows, file permissions, pipes, log analysis | Terminal |
| "Find the answer in this data", with server-verified grading | Terminal + `challenge.answer` |
| Writing a program or function that must be correct on unseen input | Compile (`program.io`) |
| Writing SQL queries | Compile `sqlite` (graded on hidden datasets). Use a terminal lab with the `sqlite3` CLI to teach the tool itself |
| HTML, CSS, DOM, browser JS | Web |
| A concept check with no environment | Quiz |
| Explanation and demonstration | Article (code blocks, callouts, video) |

---

## 6. Designing the course itself

### 6.1 Recommended section pattern

The demo courses all use this rhythm. It works well:

```
Section: <Topic>
  1. Article  — the concept, 3–6 min, ends with "In the next lab you'll…"
  2. Lab      — practice the concept, 10–25 min
  3. Quiz     — 3–5 questions, pass score 70
...
Final section: Capstone
  - One harder lab (ideally server-verified: a seeded challenge or hidden-test compile lab)
```

### 6.2 Planning checklist

1. **Outcome.** Write 3–5 "What you'll do" bullets first. They become the description, and the `skills` go on the certificate.
2. **Audience and level.** Pick `beginner`, `intermediate` or `advanced`, and state the prerequisites in the description.
3. **Outline.** 3–6 sections with 2–5 items each. Every section should end with something the learner *does*.
4. **The free preview.** Mark the first article as `preview` so visitors can sample a paid course.
5. **Required vs optional.** Make bonus labs `required: false` so they don't block the certificate.
6. **Time.** Set `estimated_minutes` on every item and `estimated_hours` on the course (roughly the sum).
7. **Verification mix.** At least one server-verified item per course (a compile lab, a seeded challenge or a quiz).
8. **Environment check.** For terminal labs, confirm the image has every tool you use. For compile labs, confirm the language is enabled in Studio → Settings.

### 6.3 Writing guidelines

- **Article → lab hand-off:** the article introduces exactly the commands and concepts the next lab checks. Put a command table in the article, and repeat it as the lab's `cheatsheet` (terminal) or as hints.
- **Quizzes** should test the misconceptions the lab exposed: `>` versus `>>`, `WHERE` versus `HAVING`. Use `code_output` questions ("what does this print?") for reading code, and add an `explanation` to every question.
- **Use the four callout tones consistently:** `tip` for shortcuts, `info` for context, `warning` for common mistakes, and `danger` for destructive commands.
- Keep the course voice and visuals consistent with [design.md](design.md) (the LEARN sub-brand). Use cover images with the same style across a track.

---

## 7. Building and uploading a course

You can work in two ways. Both produce the same database rows.

### Option A: Studio (no code, recommended for most courses)

You need the `instructor` or `admin` role. To become admin, sign up with an email listed in `ADMIN_EMAILS`.

1. **Studio → Courses → New course.** Enter a title (a slug is generated). The course starts as a **draft**.
2. **Course details:** subtitle, description (Markdown), level, tags, skills, hours, cover image (upload), and **Free** or a price in ₹.
3. **Add sections**, then **add items** to each section: Article, Lab or Quiz. Reorder with the up and down arrows.
4. **Item settings** (on every item): title, summary, minutes, *Required for completion*, *Free preview*.
5. **Articles:** use the block editor (Markdown, Code, Callout, Image, Video, File, Interactive animation). Images, videos and files upload straight to S3. Save.
6. **Quizzes:** add questions of the four types and set the pass score, max attempts, shuffle and show-answers options.
7. **Labs:** on a Lab item, either **pick an existing lab** or **Create new** (terminal, coding or web). That opens **Studio → Labs → [lab]**, a Monaco YAML editor that starts from a working template, with live validation and a check-type reference. Every save is a new version.
8. **Test as a learner.** Open each item from the course page. Do every lab end to end, fail each check on purpose, and read the `fail:` messages.
9. **Publish** from the course page. It appears at `/courses` right away. Use *Unpublish* to hide it again, or *Archive* to retire it.

### Option B: Content as code (version-controlled, good for big or reusable courses)

1. **Write each lab** as `labs/<slug>/lab.yaml`. The folder name **must equal** `metadata.slug`.
2. **Validate the labs:**
   ```bash
   npm run labs:ci        # terminal: fail-before / pass-after on real bash (most reliable on Linux)
                          # compile: starter fails, solution passes (needs JUDGE0_URL)
                          # web: solution passes file checks
   ```
3. **Add the course** to the `courses` array in [content/courses.ts](content/courses.ts). It's typed (`SeedCourse`), so your editor catches mistakes:
   ```ts
   {
     slug: "bash-scripting",
     title: "Bash Scripting",
     subtitle: "Automate your terminal.",
     description: `...markdown...`,
     level: "beginner",
     tags: ["bash"],
     skills: ["Bash", "Automation"],
     hours: 2,
     isFree: false,
     pricePaise: 49900,
     sections: [
       {
         title: "Variables and loops",
         items: [
           { kind: "article", title: "Your first script", preview: true, minutes: 5,
             blocks: [ md(`## Hello`), { type: "callout", data: { tone: "tip", md: "..." } } ] },
           { kind: "lab", title: "Lab: loops", lab: "bash-loops", minutes: 15 },        // lab = folder slug
           { kind: "quiz", title: "Quiz", passScore: 70, questions: [
               { type: "single", prompt: "...", options: ["a", "b"], correct: [1], explanation: "..." },
               { type: "code_output", prompt: "What prints?", code: "echo $((2+3))", codeLanguage: "bash", accepted: ["5"] },
           ] },
         ],
       },
     ],
   }
   ```
4. **Seed it** into Supabase (reads `.env.local`; needs `SUPABASE_SERVICE_ROLE_KEY`):
   ```bash
   npm run seed
   ```
   - Labs: a changed `lab.yaml` becomes a **new version**. An unchanged one is skipped.
   - Courses: new slugs are created **as published**. A course that already exists is **skipped**.
   - `npm run seed -- --force` **deletes and recreates** every course in the file. Don't run it against a course with real learners, because it throws away their progress. For a live course, make further edits in Studio.
   - Set `SEED_OWNER_EMAIL` to make an instructor the owner of the seeded content.
5. Open `/courses/<slug>`, test it as a learner, and fine-tune in Studio if needed.

**Mixing the two:** a common workflow is to write labs as YAML files (for review and Lab CI), seed them, and then build the course structure and articles in Studio, attaching the seeded labs with the lab picker.

### 7.1 Pre-publish checklist

- [ ] Every lab passes `npm run labs:ci` (or each step was tested by hand in the app).
- [ ] Every graded step **fails on a fresh sandbox** and passes after the intended action.
- [ ] Every check has a helpful `fail:` or `title`, and every step has 1–3 hints.
- [ ] Hidden test cases cover edge cases, and hard-coding the visible output fails.
- [ ] Terminal: every tool exists in the chosen image, `init` is idempotent, and nothing needs the internet.
- [ ] Compile: the language is enabled and its Judge0 id is correct (Studio → Settings).
- [ ] Web: every DOM check was run in the real preview.
- [ ] Articles: code fences have languages, images have alt text, and videos embed.
- [ ] Required/optional and preview flags are set as intended, and minutes and hours are filled in.
- [ ] Paid courses: the price is set, a preview item exists, and Razorpay is configured.
- [ ] Completing the course end to end issues a certificate that verifies at `/verify/<code>`.

---

## 8. Reference and extension points

### 8.1 Starter templates

Studio's **Create lab** uses these templates, which are also good copy-paste starting points: `TERMINAL_LAB_TEMPLATE`, `COMPILE_LAB_TEMPLATE` and `WEB_LAB_TEMPLATE` at the bottom of [src/lib/labs/spec.ts](src/lib/labs/spec.ts).

Working examples to copy:

| Lab | Shows |
| --- | --- |
| [labs/linux-basics](labs/linux-basics/lab.yaml) | File checks, `file.equals`, `file.mode`, running the learner's script |
| [labs/git-branches-101](labs/git-branches-101/lab.yaml) | Idempotent init, a fake remote, the git checks, a cheat sheet |
| [labs/log-detective](labs/log-detective/lab.yaml) | Seeded, server-verified challenges |
| [labs/python-fizzbuzz](labs/python-fizzbuzz/lab.yaml) | Basic `program.io` with hidden cases |
| [labs/python-two-sum](labs/python-two-sum/lab.yaml) | Pre-written I/O scaffolding, edge-case hidden tests |
| [labs/sql-select-basics](labs/sql-select-basics/lab.yaml) | SQL with a hidden prelude and a second hidden dataset |
| [labs/web-profile-card](labs/web-profile-card/lab.yaml) | All the web check families, multi-page, a read-only README |

### 8.2 Limits worth knowing

| Limit | Value |
| --- | --- |
| Lab spec size | 500 KB |
| Upload size | 100 MB |
| Compile source / stdin | 64 KiB each |
| Compile CPU / wall / memory | ≤ 15 s / ≤ 20 s / ≤ 256 MiB |
| Terminal check timeout | 10 s per check |
| `js.assert` timeout | 3 s |
| Terminal idle timeout | 0–240 min |
| Run rate limits | `COMPILE_RUNS_PER_MINUTE`, `COMPILE_RUNS_PER_DAY`, `COMPILE_CHECKS_PER_MINUTE` (env) |

### 8.3 Adding new capabilities (needs code)

| Want | Where |
| --- | --- |
| A new **article block** (e.g. an embedded diagram, a tabbed code group) | Add a Zod schema in [schema.ts](src/lib/blocks/schema.ts), a renderer case in [block-renderer.tsx](src/components/blocks/block-renderer.tsx), and an editor in [article-editor.tsx](src/components/studio/article-editor.tsx). There are no database changes: blocks are JSON. |
| A new **terminal check** | Add it to `terminalCheckSchema` in [spec.ts](src/lib/labs/spec.ts), then to `compileTerminalCheck` and `describeTerminalCheck` in [terminal-checks.ts](src/lib/labs/terminal-checks.ts). Add a test in [tests/terminal-checks.test.ts](tests/terminal-checks.test.ts). |
| A new **web check** | Add it to `webCheckSchema`, then to `evaluate()` in the harness in [web-preview.ts](src/lib/labs/web-preview.ts). |
| A new **seeded challenge** | Add a generator in [challenges.ts](src/lib/labs/challenges.ts). |
| A new **language** | Insert a row in `compile_languages` (see [the reference data migration](supabase/migrations/20261001000100_reference_data.sql)) or use Studio → Settings. |
| More **tools in the terminal** | Add apt packages in [images/linux-git/Dockerfile](images/linux-git/Dockerfile), run `./build-ext2.sh v2 900M`, host the image, register `linux-git` v2 in Studio → Settings, and reference it as `image: linux-git:2`. |

### 8.4 Interactive animations

Animations are **content, not app code**. They live in the database (and S3 for uploads), you manage them in **Studio → Animations**, and an article embeds one with an **Interactive animation** block. Adding, editing or deleting one never needs a deploy. An article can embed as many as it needs, and one animation can be reused across articles with different props.

**Two kinds, both created in Studio**

| | **Write in Studio** (`code`) | **Upload a build** (`bundle`) |
| --- | --- | --- |
| How | HTML, CSS and JS files in a code editor with a live preview and console | Choose the output folder of a build (Vite, Svelte, Three.js, p5.js, plain HTML…) |
| Packages | Listed in the **npm packages** panel (`motion` → `13.4.6`). They load from esm.sh through an import map, so `import { animate } from "motion"` works in a `type="module"` script | Bundled by your build: any packages, any versions |
| Tailwind | Tick **Tailwind CSS** to load Tailwind's browser build; use utilities and `@theme` in `<style type="text/tailwindcss">` | Whatever the build includes |
| Stored in | `interactive_versions.files` (1 MB max) | S3 under `interactives/<id>/<upload>/` (500 files, 25 MB each, 100 MB total) |

Every **Publish** creates a new immutable version, and articles always show the current one. **Versions** lets you open, load or roll back to any earlier version. **Delete** removes the animation, its versions and its uploaded files, and is blocked while any article still uses it (the **Used in** list shows which).

**Inside an animation**

- `DTA.props` holds the block's props merged over the animation's **default props**. `DTA.onProps(fn)` calls `fn(props)` now and again whenever they change (Studio edits them live).
- The page height is reported automatically, so a block without an aspect ratio or height fits the content.
- It runs in `<iframe sandbox="allow-scripts">` with an opaque origin. It can't read the site's cookies, storage or page, and `localStorage` is an in-memory stand-in. It can load scripts, fonts and data from CDNs and from its own files.
- Uploaded builds need relative asset paths. For Vite, set `base: "./"`.

**Adding one to an article**

| Field | Values | Notes |
| --- | --- | --- |
| Animation | pick from the library | Only published animations can be picked. |
| `width` | `prose` · `wide` (up to 64rem) · `full` | `wide`/`full` break out of the text column but never run under the sidebar. On phones they fit the screen. |
| `aspect` | `"16/9"`, `"4/3"`… | Prefilled from the animation's suggested ratio. Keeps the shape at any width (at least 288px tall). |
| `height` | 80–2000 (px) | A fixed height. Leave both empty to size to the content. |
| `props` | JSON object | Overrides the animation's default props for this block. |

In Markdown articles ([load-article.ts](content/github-foundations/load-article.ts)), reference animations by slug; the seed resolves it to the id:

```text
::interactive[git-branch-graph]{"title":"Merge it yourself","width":"wide","props":{"start":"branched"}}
```

**Database:** the migration [20261025000000_interactives.sql](supabase/migrations/20261025000000_interactives.sql) adds two tables, `interactives` and `interactive_versions` (service role only, like labs). Article blocks store `{ interactive_id, props, width, aspect, height, title, caption }` in the existing `articles.blocks` JSON.

**Serving:** `/embed/interactives/<id>` redirects to the current version, `/embed/interactives/<id>/v<n>/<file>`, which is cached for a year because versions never change. Anyone with the link can load an animation; they are teaching material, not gated content.

**Demo animations:** `npm run seed` loads the examples in [content/interactives/](content/interactives/) (`tcp-handshake` uses Tailwind, `git-branch-graph` uses `motion`). Each folder holds an `interactive.json` (title, description, packages, tailwind, default_props, default_aspect) and the page files. This is optional sample data; real animations are made in Studio.

### 8.6 Interactive sessions

An **interactive session** is a fourth kind of course item (`items.kind = 'session'`), next to articles, labs and quizzes. It is a step-by-step, hands-on lesson made of **scenes**. The scene decides what the experience is; the platform supplies the stage, progress, feedback, hints, saving, completion and the summary.

**Turning it on:** run [20261104000000_interactive_sessions.sql](supabase/migrations/20261104000000_interactive_sessions.sql), then Studio → Settings → **Interactive sessions** → *Let instructors add interactive sessions*. The switch only controls the Studio menu; sessions that already exist always show to learners.

**Scenes**

| Type | What it is | Finishes when |
| --- | --- | --- |
| Hands-on (`interactive`) | An animation from Studio → Animations on a large stage (`stage` or `split` layout) | The animation calls `DTA.session.complete()`, or (setting) on its first correct attempt |
| Explain (`explain`) | Article blocks (no file downloads) | It is opened |
| Quick check (`check`) | One question (single, multiple, typed), graded on the server | Answered correctly |

Every scene has a prompt, optional **hints** (revealed one at a time), a **concept** tag (groups results on the completion screen), a **takeaway** and a **feedback table**: outcome key → tone, Markdown and a hint. Check scenes use `correct`, `incorrect` and `opt:<id>` keys; answer keys and per-option feedback never reach the browser.

**Writing a scene animation (bridge v2).** Tick *Start from the interactive-session starter* when creating an animation. Inside a session:

```js
DTA.session.attempt({ outcome: "too-short", correct: false }); // the player shows your feedback for "too-short"
DTA.session.complete();                                        // unlocks Continue
DTA.session.progress(0.5);                                     // fills the scene's progress segment
DTA.session.save({ any: "json" });                             // resume state (≤ 16 KB)
DTA.session.onInit((s) => restore(s.state));                   // runs once the player sends saved state
DTA.session.onHint((index, text) => highlightSomething());
```

Outside a session (in an article) these calls do nothing, so one animation works in both places. Sessions load animations with `?bridge=2` (served under `v<n>-b2/`) so a copy cached before bridge v2 is never reused; article URLs are unchanged.

**The kit (optional):** link `dta-kit.css` / `dta-kit.js` in a Studio-written animation (they're inlined automatically) or `/embed/kit/v1/dta-kit.{css,js}` from an uploaded build. `window.DTAKit` gives design tokens, `celebrate / shake / pulse / highlight`, `announce`, `dragToZones`, `sortable`, `slider`, `choices` and `stepper`, all keyboard-accessible and reduced-motion aware. It's a library, not a template.

**Progress and trust:** per-scene state lives in `session_progress`; completion goes through `completeItem()` like every other item, so course progress and certificates are unchanged. Evidence is `client` when a hands-on scene must be finished (same as terminal labs) and `server` when only checks/explain scenes are required. The score is informational (first-try, no-hint scenes).

**Studio:** the session editor has a live preview that records nothing and an **outcome log** that lists every `DTA.session` call and offers to add feedback for outcomes that have none. Below the editor, **Insights** show per-scene reach, completion, attempts, first-try rate, hint use and the most common wrong outcomes. An animation used by a session can't be deleted.

**Content as code:** `kind: "session"` items in a seed course (see [content/git-by-doing/course.ts](content/git-by-doing/course.ts)); `interactive_id` may be an animation slug. Demo animations: `staging-sorter`, `ff-or-merge`, `flow-order`, plus the GitHub Foundations practice animations `undo-picker`, `conflict-resolver`, `remote-sync`, `merge-methods` and two reusable, props-driven ones: **`scenario-picker`** (situations → pick the best option; `ranked: true` reports `too-much` / `too-little`) and **`match-zones`** (drag items onto targets, or into the blanks of a code file with `mode: "code"`). See their `interactive.json` for the props and outcome keys.

`npm run seed -- --sync-sessions` adds or updates session items in courses that already exist (matched by section and title) without recreating the course, so enrollments and progress are untouched.

### 8.5 Where to read more

- [README.md](README.md): setup for Supabase, S3, Judge0, CheerpX, Amplify, Razorpay and the AI tutor
- [Interactive Developer Learning Platform — System Design.md](<Interactive Developer Learning Platform — System Design.md>): §2 content model, §4 terminal sandbox, §5 compile service, §6 lab spec and trust model
- [design.md](design.md): visual design system
