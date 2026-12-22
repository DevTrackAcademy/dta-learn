# Section 1: Meet the shell

> Items: **1.1** Article (preview) · **1.2** Lab `linux-shell-tour` · **1.3** Quiz
> Section description: Open a terminal, read the prompt, and move around the filesystem.

---

## 1. Video script: "Your first five minutes in a terminal" (≈6 min)

### Audience snapshot

| | |
| --- | --- |
| **They already know** | How to use a computer with a mouse: folders, files, double-clicking, the "path" bar in a file explorer. Many have seen a terminal in a film or tutorial but never typed into one. |
| **Cover most** | (1) Terminal vs shell vs command. (2) Reading the prompt `user@host:~$`. (3) The shape of a command: `command -options arguments`. (4) `pwd`, `ls`, `cd` and the idea of a **current directory**. (5) Absolute vs relative paths, `~`, `.` and `..`. |
| **Ignore for now** | Kernels and distros (one sentence max), shell variants (zsh, fish), history of Unix, tab-completion internals, wildcards, permissions columns in `ls -l` (Section 5), environment variables (Section 6). |
| **How to explain** | **The building analogy:** the filesystem is a building, `/` is the ground-floor lobby, every directory is a room with doors to smaller rooms. **You are always standing in one room**: that's the current directory, and `pwd` tells you which. An absolute path is a full street address from the lobby; a relative path is "two doors down from where you're standing". Show the file explorer and the terminal side by side, doing the same move in both. |
| **Tone** | Calm, "you can't break anything here". Normalize typos and error messages. |

### Script

| Time | On screen | Narration |
| --- | --- | --- |
| 0:00 | Title card "Meet the shell" | "In the next six minutes you'll type your first Linux commands, and by the end you'll be able to move around a Linux machine without a mouse." |
| 0:15 | Split: file explorer (left), terminal (right) | "This is a file explorer; you've used one forever. This is a terminal. It shows exactly the same files. The only difference is that you ask with words instead of clicks." |
| 0:40 | Highlight the terminal window, then the text inside | "Two words you'll hear: the **terminal** is the window. The **shell** is the program inside it that reads what you type and runs it. On most Linux machines that shell is called Bash." |
| 1:05 | Zoom on the prompt `user@dta:~$` | "This is the prompt. It's saying: you're `user`, on a machine called `dta`, you're in `~`, which means your home folder, and the dollar sign says it's waiting for you." |
| 1:30 | Type `pwd` | "First command: `pwd`, print working directory. You're always standing *somewhere*. `pwd` tells you where: `/home/user`." |
| 1:55 | Type `ls`, then `ls -l`, then `ls -la` | "`ls` lists what's here. Add an **option**, `-l`, for the long view. Add `a` to show hidden files: the ones whose names start with a dot. Options change *how* a command behaves." |
| 2:30 | Key-idea card: `command  -options  arguments` | "Almost every command has this shape. The command, then options with a dash, then arguments: what to act on. `ls -l /etc` means: list, in long form, the folder `/etc`." |
| 3:00 | Building diagram, `/` as lobby | "Linux has one tree of folders starting at `/`, called root. Picture a building: `/` is the lobby, `/home` is a corridor, `/home/user` is your room." |
| 3:30 | Type `cd /etc`, `pwd`, `cd ~`, `pwd` | "`cd` moves you. `cd /etc` walks to `/etc` from the lobby. That's an **absolute** path: it starts with a slash, so it works from anywhere. `cd ~` always brings you home." |
| 4:10 | `mkdir -p demo/a/b` off-camera prepared. `cd demo`, `cd a`, `pwd`, `cd ..`, `pwd` | "A **relative** path starts from where you're standing. `cd a` means 'the room called a, right here'. Two dots means 'the room I came from', one level up. One dot means 'right here'." |
| 4:50 | Type `cd nope` → error | "Typo? You get an error. Nothing breaks. Read the message: 'No such file or directory'. It's telling you exactly what's wrong." |
| 5:15 | Press Tab to complete `cd de<TAB>` | "Pro tip: press Tab and the shell finishes the name for you. Fewer typos, faster typing." |
| 5:35 | Type `man ls`, scroll, press `q` | "Stuck on a command? `man` opens its manual. Press `q` to quit." |
| 5:50 | Outro card | "Next, in the lab, you'll explore a folder tree, find a hidden file, and prove where you are with `pwd`. See you there." |

**Recording notes:** keep the terminal font huge. Pause about half a second after each Enter so viewers can read the output. Pre-create `~/demo/a/b` and a hidden `.hidden-note` before recording.

---

## 2. Article 1.1: What is the shell?

- **title:** What is the shell?
- **summary:** Terminals, shells, prompts and the anatomy of a command.
- **estimated_minutes:** 12 · **required:** true · **is_preview:** true

<!-- BLOCK type=markdown -->
````markdown
A Linux machine has a graphical desktop, but most real work (on servers, in the cloud, in containers, on Raspberry Pis) happens in a **terminal**. In this course you'll use a real Debian Linux machine that runs entirely in your browser tab. You can't break it, and every lab starts fresh.

Watch the short video first, then use the article as your reference.
````

<!-- BLOCK type=video provider=file url=https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/linux-foundations/videos/c20bf900-v1-meet-the-shell.mp4 title="Your first five minutes in a terminal" -->

<!-- BLOCK type=markdown -->
````markdown
## Terminal, shell, command

| Word | What it is |
| --- | --- |
| **Terminal** | The window that shows text and takes your keystrokes. |
| **Shell** | The program inside the terminal that reads what you type, runs it, and shows the result. Ours is **Bash**. |
| **Command** | A program you ask the shell to run, like `ls` or `pwd`. |

## Reading the prompt

When the shell is ready for you, it shows a **prompt**:

```text
user@dta:~$
```

| Part | Meaning |
| --- | --- |
| `user` | Who you are logged in as |
| `dta` | The machine's name |
| `~` | Where you are right now. `~` is shorthand for your home folder, `/home/user` |
| `$` | "Ready. Type a command." (It's `#` when you're the all-powerful `root` user.) |

## The shape of a command

Almost every command follows the same pattern:

```text
command  -options  arguments
```

- The **command** is what to run: `ls`
- **Options** change how it runs. They start with `-`: `-l` (long format), `-a` (all, including hidden)
- **Arguments** are what to act on: `/etc`

So `ls -la /etc` means *"list, in long format, all files including hidden ones, in the folder `/etc`"*. Short options can be combined: `-la` is the same as `-l -a`.
````

<!-- BLOCK type=markdown -->
````markdown
## One tree, starting at `/`

Linux has **no drive letters**. Everything (your files, programs, settings, even devices) lives in **one tree of folders** that starts at `/`, called **root**.

```text
/
├── etc/        system settings
├── home/
│   └── user/   your home folder (~)
├── tmp/        temporary files
├── usr/        installed programs
└── var/        logs and changing data
```

At any moment, the shell is **standing in one folder**: your **current working directory**. Commands act there unless you say otherwise.
````

<!-- BLOCK type=interactive slug=fs-path-explorer width=wide aspect=16/9 title="Walk the tree" caption="Type cd commands and watch where you end up. Try an absolute path, then a relative one." props={"start":"/home/user","challenge":"/home/user/projects/site"} -->

<!-- BLOCK type=markdown -->
````markdown
## Moving around: `pwd`, `ls`, `cd`

| Command | What it does |
| --- | --- |
| `pwd` | **P**rint **w**orking **d**irectory: where am I? |
| `ls` | List what's in the current folder |
| `ls -l` | Long list: size, date, permissions |
| `ls -a` | Include hidden files (names that start with `.`) |
| `ls /etc` | List a different folder without moving |
| `cd /etc` | Go to `/etc` |
| `cd ..` | Go up one level |
| `cd ~` or just `cd` | Go home |
| `cd -` | Go back to the previous folder |
| `cat file.txt` | Print a file's contents |

## Absolute vs relative paths

An **absolute path** starts with `/` and is the full address from root. It works no matter where you are:

```bash
cd /home/user/projects
```

A **relative path** starts from where you're standing right now:

```bash
cd projects        # the folder called projects, here
cd ./projects      # same thing: . means "here"
cd ../downloads    # up one level, then into downloads
```

| Symbol | Means |
| --- | --- |
| `/` at the start | Root, the top of the tree |
| `~` | Your home folder, `/home/user` |
| `.` | The current folder |
| `..` | The parent folder, one level up |
````

<!-- BLOCK type=callout tone=tip -->
````markdown
Press **Tab** to auto-complete file and folder names. Press it twice to see all the options. Press **↑** to bring back your previous command.
````

<!-- BLOCK type=callout tone=info title="Hidden files" -->
````markdown
Any file whose name starts with a dot, like `.bashrc`, is **hidden**. Nothing special protects it; `ls` just skips it unless you add `-a`. Settings files are usually hidden so they don't clutter your folders.
````

<!-- BLOCK type=callout tone=warning title="Spaces matter" -->
````markdown
`cd my folder` tries to go to `my` with an extra argument `folder`. Use quotes: `cd "my folder"`. Linux names are also **case-sensitive**: `Docs` and `docs` are different folders.
````

<!-- BLOCK type=markdown -->
````markdown
## Getting help

- `man ls` opens the manual for `ls`. Use arrow keys to scroll, `/word` to search, and `q` to quit.
- `ls --help` prints a shorter summary.
- Error messages are your friend. `No such file or directory` means the path is wrong. Check it with `pwd` and `ls`.

## In the next lab you'll…

Explore a folder tree with `pwd`, `ls` and `cd`, create a file deep inside it, find a **hidden** file, and prove you know exactly where you're standing.
````

---

## 3. Interactive animation spec: `fs-path-explorer`

| Field | Value |
| --- | --- |
| **slug** | `fs-path-explorer` |
| **title** | Walk the filesystem tree |
| **description** | A mini terminal next to a live folder tree. Typing `cd`, `pwd` and `ls` moves a "you are here" marker and shows absolute vs relative paths resolving step by step. |
| **default_aspect** | `16/9` |
| **packages** | `motion` |
| **tailwind** | optional |

### Learning goal

The learner should *see* that `cd` moves a single "you are here" marker, that absolute paths start from `/`, and that relative paths start from the marker.

### Layout

- **Left (55%): a fake terminal.** Prompt shows `user@dta:<cwd>$` with `~` substitution, an input line and a scrolling history.
- **Right (45%): the tree.** An SVG or HTML indented tree with folder icons. The current folder has an accent ring and a "you are here" pin. The path breadcrumb sits above the tree.
- **Bottom strip:** a challenge banner ("Get to `/home/user/projects/site`") and a **Reset** button.

### Props (`default_props`)

```json
{
  "start": "/home/user",
  "challenge": "/home/user/projects/site",
  "tree": {
    "/": ["etc", "home", "tmp", "var"],
    "/etc": ["hostname", "passwd"],
    "/home": ["user"],
    "/home/user": ["projects", "downloads", ".bashrc"],
    "/home/user/projects": ["site", "notes.txt"],
    "/home/user/projects/site": ["index.html"],
    "/home/user/downloads": ["photo.jpg"],
    "/var": ["log"],
    "/var/log": ["syslog"]
  }
}
```

Names without a key in `tree` are files.

### Supported commands

| Input | Behaviour |
| --- | --- |
| `pwd` | Prints cwd. The breadcrumb pulses. |
| `ls`, `ls -a`, `ls <path>` | Lists children (hides dot-names unless `-a`). Listed items flash in the tree. |
| `cd <path>` | **Animated resolution:** the path is split into segments shown as chips under the input. For each segment the marker animates: `/` jumps to root, `..` moves up, `.` pulses in place, and a name moves down. Each hop takes about 250ms with motion's `animate`. An invalid segment turns its chip red, shakes the marker, and prints `bash: cd: <path>: No such file or directory`. |
| `cd`, `cd ~` | Animates home. |
| `cd -` | Returns to the previous cwd. |
| `clear` | Clears history. |
| anything else | `<cmd>: command not found in this demo (try pwd, ls, cd)` |

### Teaching overlays

- After each `cd`, show a caption: **"Absolute: started from /"** or **"Relative: started from /home/user/projects"**, with the start point highlighted.
- Clicking a folder in the tree fills the input with the **relative** path to it from cwd, and holding Shift fills the **absolute** path. This teaches that both reach the same place.

### Session outcomes (bridge v2)

| Outcome | When | correct |
| --- | --- | --- |
| `reached` | cwd equals `challenge` | true → also `DTA.session.complete()` |
| `bad-path` | a `cd` fails | false |
| `absolute-used` / `relative-used` | informational on each successful `cd` | true |

Call `DTA.kit.celebrate()` on `reached`.

### Accessibility and acceptance

- The input is a real `<input>`. The tree is a `role="tree"` with `aria-current` on cwd, and `announce()` reads "Now in /home/user/projects".
- Under reduced motion, the marker jumps without animating.
- **Accept when:** `cd ../downloads` from `/home/user/projects` animates up then down; `cd /etc` animates from root; `cd nope` errors without moving; Reset restores `start`.

---

## 4. Lab 1.2: `linux-shell-tour`

<!-- FILE labs/linux-shell-tour/lab.yaml -->
```yaml
apiVersion: labs/v1
kind: Lab
metadata:
  slug: linux-shell-tour
  title: Tour the filesystem
  description: Use pwd, ls and cd to explore a folder tree, create a file deep inside it, and uncover a hidden file.
  tags: [linux, cli, navigation]
  difficulty: beginner
  estimatedMinutes: 15
runtime:
  type: terminal
  image: linux-git
  limits: { idleTimeoutMinutes: 30 }
init:
  - run: |
      rm -rf ~/tour
      mkdir -p ~/tour/a/b/c ~/tour/docs ~/tour/notes
      echo "Welcome to the tour. Hidden files start with a dot." > ~/tour/README.txt
      echo "penguin" > ~/tour/docs/.secret
      echo "Buy more coffee" > ~/tour/notes/todo.txt
ui:
  cwd: /home/user/tour
  cheatsheet:
    - title: Where am I?
      items:
        - { cmd: pwd, desc: "Print the current folder" }
        - { cmd: ls, desc: "List this folder" }
        - { cmd: ls -la, desc: "List everything, including hidden files" }
    - title: Moving
      items:
        - { cmd: cd folder, desc: "Go into a folder (relative)" }
        - { cmd: cd /abs/path, desc: "Go to an absolute path" }
        - { cmd: cd .., desc: "Up one level" }
        - { cmd: cd ~, desc: "Go home" }
    - title: Reading and making
      items:
        - { cmd: cat file, desc: "Print a file" }
        - { cmd: touch file, desc: "Create an empty file" }
steps:
  - id: explore
    title: Look around
    instructions: |
      You're in `~/tour`. Use the **Run** buttons (or type the commands) to see where you are
      and what's here. Then read the README.

      Notice that `ls` and `ls -la` show different things. What's the difference?
    cmds: [pwd, ls, ls -la, cat README.txt, ls docs]

  - id: deep-file
    title: Go deep and create a file
    instructions: |
      Walk down into `a/b/c`, one folder at a time or all at once, and create an empty file
      called **here.txt** there with `touch here.txt`.

      Then come back up to `~/tour` using `..`.
    checks:
      - type: file.exists
        path: ~/tour/a/b/c/here.txt
        title: here.txt exists in a/b/c
        fail: "No ~/tour/a/b/c/here.txt yet. Run `pwd` to check where you are, then `cd a/b/c` and `touch here.txt`."
    hints:
      - "`cd` accepts a whole relative path like `a/b/c`."
      - "`touch here.txt` creates an empty file in the current folder."
      - "`cd ~/tour/a/b/c && touch here.txt`"
    solution: touch ~/tour/a/b/c/here.txt

  - id: where-am-i
    title: Prove where you are
    instructions: |
      Go into `~/tour/a/b/c` again. Save its **absolute path** into a file by running:

      ```bash
      pwd > ~/tour/where.txt
      ```

      The `>` sends the output of `pwd` into a file instead of the screen. You'll learn all
      about it in Section 3.
    checks:
      - type: file.equals
        path: ~/tour/where.txt
        content: /home/user/tour/a/b/c
        title: where.txt holds the absolute path of c
        fail: "where.txt doesn't contain /home/user/tour/a/b/c. `cd` into a/b/c first, then run `pwd > ~/tour/where.txt`."
    hints:
      - "Absolute paths start with `/`. `pwd` always prints one."
      - "`cd ~/tour/a/b/c` then `pwd > ~/tour/where.txt`"
    solution: cd ~/tour/a/b/c && pwd > ~/tour/where.txt

  - id: hidden
    title: Find the hidden word
    instructions: |
      Somewhere in `~/tour/docs` is a **hidden** file. Plain `ls` won't show it.

      Find it, read it with `cat`, and save the word inside to `~/tour/answer.txt`:

      ```bash
      echo WORD > ~/tour/answer.txt
      ```

      (Replace `WORD` with what you found.)
    checks:
      - type: file.equals
        path: ~/tour/answer.txt
        content: penguin
        title: answer.txt contains the hidden word
        fail: "answer.txt doesn't hold the hidden word. Try `ls -a ~/tour/docs` to reveal hidden files, then `cat` the one starting with a dot."
    hints:
      - "Hidden files start with a dot. Which `ls` option shows them?"
      - "`ls -a ~/tour/docs`"
      - "`cat ~/tour/docs/.secret`, then `echo <word> > ~/tour/answer.txt`"
    solution: cat ~/tour/docs/.secret > ~/tour/answer.txt

  - id: manual
    title: "Bonus: read a manual"
    instructions: |
      Run `man ls` and find the option that sorts files by **modification time**.
      Press `/` to search, type `time`, and press `n` for the next match. Press `q` to quit.

      Then try it: `ls -lt ~/tour`. This step isn't graded.
    cmds: [man ls, ls -lt ~/tour]
```

---

## 5. Quiz 1.3: Paths and navigation

```yaml
passScore: 70
maxAttempts: null
shuffleQuestions: true
showAnswers: true
questions:
  - type: single
    prompt: "You're in `/home/user/projects`. Which command takes you to `/home/user`?"
    options: ["`cd /`", "`cd ..`", "`cd ./home`", "`cd projects`"]
    correct: [1]
    explanation: "`..` is the parent folder, one level up. `cd /` goes all the way to root, and the other two look *inside* the current folder."

  - type: single
    prompt: "Which of these is an **absolute** path?"
    options: ["`docs/notes.txt`", "`./notes.txt`", "`/etc/hostname`", "`../notes.txt`"]
    correct: [2]
    explanation: "Absolute paths start with `/`, the root of the tree, so they work from anywhere. The others are relative to where you're standing."

  - type: code_output
    prompt: "What does this print?"
    code: |
      cd /var/log
      cd ..
      pwd
    codeLanguage: bash
    accepted: ["/var"]
    explanation: "`cd ..` moves from `/var/log` up one level to `/var`, and `pwd` prints the current folder."

  - type: multiple
    prompt: "Which commands would show a hidden file named `.env`? Select all that apply."
    options: ["`ls -a`", "`ls -la`", "`ls -l`", "`ls -A`"]
    correct: [0, 1, 3]
    explanation: "`-a` (all) and `-A` (almost all, which skips `.` and `..`) both include dot-files. `-l` only changes the format, so hidden files stay hidden."

  - type: text
    prompt: "Which command prints the folder you're currently in?"
    accepted: ["pwd"]
    explanation: "`pwd` stands for *print working directory*."
```
