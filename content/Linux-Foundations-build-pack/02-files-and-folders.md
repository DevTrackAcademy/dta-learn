# Section 2: Files and folders

> Items: **2.1** Article · **2.2** Lab `linux-files` · **2.3** Quiz
> Section description: Make, copy, move, rename and delete files and folders.

---

## 1. Video script: "Managing files without a mouse" (≈6 min)

### Audience snapshot

| | |
| --- | --- |
| **They already know** | `pwd`, `ls`, `cd`, absolute vs relative paths, `~`, `..` (Section 1). Drag-and-drop file management in a GUI. |
| **Cover most** | (1) `mkdir` and `mkdir -p`. (2) `touch`. (3) `cp` vs `mv`. In particular, **`mv` is also rename**. (4) `rm`, `rm -r`, and that **there is no Recycle Bin**. (5) Globs: `*.txt`. (6) Editing a file in `nano` (open, edit, Ctrl+O, Enter, Ctrl+X). |
| **Ignore for now** | `rsync`, hard and soft links, `cp -a` preserve flags, vim (one sentence: "there's also vim; nano is friendlier"), inodes, brace expansion beyond a single example. |
| **How to explain** | **cp = photocopier, mv = picking it up and putting it down.** After `cp` there are two; after `mv` there's one in a new place. Renaming is just moving to a new name in the same room. For `rm`, show a shredder icon: *no undo*. Show the GUI and terminal side by side once for `mkdir` so they map the concept, then stay in the terminal. |
| **Tone** | Confident, slightly serious when you get to `rm -rf`. |

### Script

| Time | On screen | Narration |
| --- | --- | --- |
| 0:00 | Title card | "Last time you learned to walk around. Today you'll start rearranging the furniture: making, copying, moving and deleting files." |
| 0:15 | `mkdir projects`, `ls` | "`mkdir` makes a directory. That's it." |
| 0:30 | `mkdir projects/site/css` → error; then `mkdir -p projects/site/css` | "Try to make a folder inside folders that don't exist yet, and you'll get an error. Add `-p` for parents and it creates the whole chain. `-p` also doesn't complain if the folder already exists, which makes it great in scripts." |
| 1:10 | `touch notes.txt`, `ls -l` | "`touch` creates an empty file. Strictly speaking it updates a file's timestamp, but creating empty files is what everyone uses it for." |
| 1:30 | Photocopier graphic, then `cp notes.txt backup.txt`, `ls` | "`cp` copies. Source first, destination second. Now there are two files." |
| 2:00 | `cp -r projects projects-copy` | "To copy a folder and everything inside it, add `-r` for recursive." |
| 2:20 | Hand graphic, then `mv backup.txt projects/`, `ls`, `ls projects` | "`mv` moves. Same shape: source, then destination. After a move there's still only one file. It's just somewhere else." |
| 2:50 | `mv notes.txt todo.txt` | "Here's the surprise: there's no rename command. Renaming is just moving to a new name in the same folder." |
| 3:15 | `touch a.tmp b.tmp c.tmp`, `ls *.tmp` | "The star is a **wildcard**. `*.tmp` means every name that ends in `.tmp`. The shell expands it into the list of matching names before the command even runs." |
| 3:45 | Shredder graphic, then `rm a.tmp`, `rm *.tmp` | "`rm` removes. And this is important: there is **no recycle bin**. Gone means gone." |
| 4:10 | `rm projects-copy` → error; `rm -r projects-copy` | "To delete a folder and its contents, use `-r`. You'll also see `rm -rf`, where `f` means force: no questions, no warnings." |
| 4:35 | Danger card: `rm -rf` | "Before you hit Enter on any `rm -r`, run `ls` with the same path first, and read it. Professionals do this every single time." |
| 5:00 | `nano config.ini` | "To edit a file in the terminal, use `nano`. It opens in the terminal. Move with the arrow keys and just type." |
| 5:25 | Highlight the shortcut bar, then Ctrl+O, Enter, Ctrl+X | "The bottom bar lists shortcuts. The caret means Ctrl. Ctrl+O writes the file out (press Enter to confirm the name), and Ctrl+X exits." |
| 5:50 | Outro card | "In the lab, you'll turn a messy folder into a tidy project. Be careful with that `rm`." |

**Recording notes:** prepare `config.ini` with `debug = false`. Keep a GUI file manager open for the first 30 seconds only.

---

## 2. Article 2.1: Create, copy, move, delete

- **title:** Create, copy, move, delete
- **summary:** Managing files from the command line, plus editing with nano.
- **estimated_minutes:** 12 · **required:** true · **is_preview:** false

<!-- BLOCK type=markdown -->
````markdown
Everything you do in a file explorer (new folder, copy, paste, rename, delete) has a short command. Once you know them, you'll be faster than with a mouse, and you can use them on servers that don't have a screen at all.
````

<!-- BLOCK type=video provider=file url=https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/linux-foundations/videos/68c55ce8-v2-managing-files-without-a-mouse.mp4 title="Managing files without a mouse" -->

<!-- BLOCK type=markdown -->
````markdown
## Making things

| Command | What it does |
| --- | --- |
| `mkdir reports` | Make a folder |
| `mkdir -p site/css/fonts` | Make a folder **and any missing parents**. No error if it exists |
| `touch notes.txt` | Create an empty file (or update its timestamp) |

## Copying and moving

| Command | What it does |
| --- | --- |
| `cp a.txt b.txt` | Copy a file. Now there are two |
| `cp a.txt backup/` | Copy into a folder, keeping the name |
| `cp -r site site-old` | Copy a folder and everything in it (**r**ecursive) |
| `mv a.txt docs/` | Move a file into a folder |
| `mv old.txt new.txt` | **Rename**: a move within the same folder |
| `mv site website` | Rename a folder (no `-r` needed) |

Both `cp` and `mv` follow the same order: **source first, destination last.**
````

<!-- BLOCK type=interactive slug=file-ops-sim width=wide aspect=16/9 title="cp vs mv vs rm" caption="Run each command and watch what happens to the files. Which one leaves two copies?" props={"mode":"free"} -->

<!-- BLOCK type=markdown -->
````markdown
## Wildcards (globs)

The shell expands patterns into matching names **before** the command runs:

| Pattern | Matches |
| --- | --- |
| `*.txt` | Every name ending in `.txt` |
| `report-*` | Every name starting with `report-` |
| `photo?.jpg` | `photo1.jpg`, `photoA.jpg`: `?` is exactly one character |

```bash
ls *.log          # see what matches first
mv *.jpg pictures/
```

## Deleting

| Command | What it does |
| --- | --- |
| `rm file.txt` | Delete a file |
| `rm *.tmp` | Delete everything that matches |
| `rmdir empty-folder` | Delete an **empty** folder |
| `rm -r folder` | Delete a folder **and everything in it** |
| `rm -i *.txt` | Ask before each deletion |
````

<!-- BLOCK type=callout tone=danger title="There is no undo" -->
````markdown
`rm` does **not** use a recycle bin. Deleted files are gone. `rm -rf` (recursive + force) deletes without asking.

Habit that saves careers: run `ls` with the exact same path or pattern **first**, read the list, *then* swap `ls` for `rm`.
````

<!-- BLOCK type=callout tone=warning title="Common mistake: mv onto an existing file" -->
````markdown
`mv draft.txt final.txt` silently **overwrites** `final.txt` if it exists. The same goes for `cp`. Add `-i` (`mv -i`, `cp -i`) to be asked first.
````

<!-- BLOCK type=markdown -->
````markdown
## Editing with nano

`nano` is a simple editor that runs inside the terminal.

```bash
nano config.ini
```

- Move with the arrow keys and type to edit.
- **Ctrl+O** then **Enter** saves ("write **O**ut").
- **Ctrl+X** exits. If you have unsaved changes it asks first; press `Y` then Enter.
- The bottom two lines list every shortcut. `^` means Ctrl.
````

<!-- BLOCK type=code language=ini filename=config.ini -->
```ini
[app]
debug = false
port = 8080
```

<!-- BLOCK type=callout tone=tip -->
````markdown
To see a file without editing it, use `cat file` for short files or `less file` for long ones (press `q` to quit `less`). `head` and `tail` show just the first or last 10 lines.
````

<!-- BLOCK type=markdown -->
````markdown
## In the next lab you'll…

Turn a messy `~/files` folder into a tidy project: build a folder structure with `mkdir -p`, copy a template, move a photo, delete temp files with a wildcard, and flip a setting in `nano`.
````

---

## 3. Interactive animation spec: `file-ops-sim`

| Field | Value |
| --- | --- |
| **slug** | `file-ops-sim` |
| **title** | cp vs mv vs rm |
| **description** | A mini terminal above a "desk" of file cards and folder trays. Commands animate the cards: cp duplicates, mv slides, rm shreds. |
| **default_aspect** | `16/9` |
| **packages** | `motion` |

### Learning goal

Make the *count* of files visible: `cp` → two, `mv` → one somewhere else, `rm` → zero. Show that rename is a move, and that globs expand first.

### Layout

- **Top (30%):** the terminal input and the last 3 lines of output.
- **Bottom (70%): a "desk"** with folder trays (`docs/`, `pictures/`, `backup/`) and loose file cards in the current folder. Each card shows its name.

### Props

```json
{
  "mode": "free",
  "files": ["notes.txt", "photo.jpg", "a.tmp", "b.tmp", "report.txt"],
  "folders": ["docs", "pictures", "backup"],
  "tasks": [
    { "prompt": "Make a copy of notes.txt called notes.bak", "expect": { "exists": ["notes.txt", "notes.bak"] } },
    { "prompt": "Rename report.txt to final.txt", "expect": { "exists": ["final.txt"], "missing": ["report.txt"] } },
    { "prompt": "Move photo.jpg into pictures", "expect": { "exists": ["pictures/photo.jpg"], "missing": ["photo.jpg"] } },
    { "prompt": "Delete every .tmp file in one command", "expect": { "missing": ["a.tmp", "b.tmp"] } }
  ]
}
```

`mode: "free"` shows the desk with no tasks. `mode: "tasks"` shows the task list with checkmarks.

### Commands and animations

| Command | Animation |
| --- | --- |
| `cp SRC DST` | The card **duplicates**: a ghost copy peels off the original (scale and opacity) and flies to DST (a tray or a new name in place). A counter shows "2 files". |
| `mv SRC DIR/` | The card **slides** into the tray. The original spot leaves a dashed outline that fades. |
| `mv OLD NEW` | The card's label **morphs** (old name crossfades to new) without moving. The caption says "rename = move in place". |
| `rm FILE` | The card drops into a **shredder** strip at the bottom and splits into strips. The caption says "No recycle bin." |
| `rm *.tmp` | **First** the glob chip expands into `rm a.tmp b.tmp` (typed out over 400ms), then each card shreds. Teaches expansion before running. |
| `mkdir NAME` | A new tray drops in. |
| `ls`, `ls DIR` | The listed cards bounce once. |
| `cp DIR …` without `-r` | Error `cp: -r not specified; omitting directory`, and the tray shakes. |
| `rm DIR` without `-r` | Error `rm: cannot remove 'DIR': Is a directory`. |

Overwriting: `mv a b` when `b` exists. Card `b` fades out with a red flash and the caption "b was overwritten (no warning!)".

### Session outcomes

| Outcome | When | correct |
| --- | --- | --- |
| `task-<n>-done` | Task n's expect is satisfied | true |
| `overwrote` | An overwrite happened | false |
| `used-cp-for-move` | A move task was done with cp (original still present) | false |
| `all-done` | All tasks done → `complete()` | true |

### Acceptance

- `rm *.tmp` visibly expands the glob before shredding.
- After `cp notes.txt docs/`, both cards are visible.
- Reset restores the initial desk.
- Keyboard: Up and Down arrows recall command history.

---

## 4. Lab 2.2: `linux-files`

<!-- FILE labs/linux-files/lab.yaml -->
```yaml
apiVersion: labs/v1
kind: Lab
metadata:
  slug: linux-files
  title: Tidy up a messy folder
  description: Build a project structure, copy a template, move a photo, clean up temp files with a wildcard, and edit a config in nano.
  tags: [linux, cli, files]
  difficulty: beginner
  estimatedMinutes: 20
runtime:
  type: terminal
  image: linux-git
  limits: { idleTimeoutMinutes: 30 }
shell:
  rc: "export EDITOR=nano"
init:
  - run: |
      rm -rf ~/files
      mkdir -p ~/files/pictures
      cd ~/files
      printf '<!doctype html>\n<h1>Hello</h1>\n' > template.html
      echo "jpg-bytes" > photo.jpg
      touch a.tmp b.tmp c.tmp
      printf '[app]\ndebug = false\nport = 8080\n' > config.ini
ui:
  cwd: /home/user/files
  cheatsheet:
    - title: Make
      items:
        - { cmd: mkdir -p a/b/c, desc: "Make folders and missing parents" }
        - { cmd: touch file, desc: "Create an empty file" }
    - title: Copy and move
      items:
        - { cmd: cp src dst, desc: "Copy (two files afterwards)" }
        - { cmd: mv src dst, desc: "Move or rename (one file afterwards)" }
    - title: Delete
      items:
        - { cmd: ls *.tmp, desc: "Preview what a pattern matches" }
        - { cmd: rm file, desc: "Delete. No recycle bin!" }
    - title: Edit
      items:
        - { cmd: nano file, desc: "Ctrl+O, Enter to save · Ctrl+X to exit" }
steps:
  - id: explore
    title: Survey the mess
    instructions: |
      This folder is a mess. Have a look at what's here, including what's inside `config.ini`.
    cmds: [ls -la, cat config.ini, cat template.html]

  - id: structure
    title: Build the project structure
    instructions: |
      Create this structure inside `~/files` **in one command**:

      ```text
      projects/
      └── site/
          ├── css/
          └── js/
      ```
    checks:
      - type: dir.exists
        path: ~/files/projects/site/css
        title: projects/site/css exists
        fail: "projects/site/css is missing. `mkdir` needs `-p` to create the parent folders too."
      - type: dir.exists
        path: ~/files/projects/site/js
        title: projects/site/js exists
        fail: "projects/site/js is missing. You can pass more than one path to `mkdir -p`."
    hints:
      - "Plain `mkdir` fails when the parent folders don't exist yet. Which option fixes that?"
      - "`mkdir -p` accepts several paths at once."
      - "`mkdir -p projects/site/css projects/site/js`"
    solution: mkdir -p ~/files/projects/site/css ~/files/projects/site/js

  - id: copy
    title: Copy the template
    instructions: |
      Copy `template.html` to **`projects/site/index.html`**. Keep the original. You'll reuse it later.
    checks:
      - type: file.equals
        path: ~/files/projects/site/index.html
        content: |
          <!doctype html>
          <h1>Hello</h1>
        title: index.html is a copy of the template
        fail: "projects/site/index.html is missing or different. Use `cp <source> <destination>`."
      - type: file.exists
        path: ~/files/template.html
        title: The original template is still there
        fail: "template.html is gone. Did you use `mv` instead of `cp`? Restart the lab to get it back."
    hints:
      - "Copy is `cp`. Source first, destination last."
      - "`cp template.html projects/site/index.html`"
    solution: cp ~/files/template.html ~/files/projects/site/index.html

  - id: move
    title: File the photo
    instructions: |
      Move `photo.jpg` into the `pictures` folder. There should be **only one** `photo.jpg` afterwards.
    checks:
      - type: file.exists
        path: ~/files/pictures/photo.jpg
        title: pictures/photo.jpg exists
        fail: "pictures/photo.jpg isn't there yet. Use `mv photo.jpg pictures/`."
      - type: script.custom
        title: photo.jpg is no longer loose in ~/files
        script: |
          [ ! -e ~/files/photo.jpg ]
        fail: "There's still a photo.jpg in ~/files. Did you copy instead of move? Delete the loose one, or use `mv`."
    hints:
      - "Moving is `mv`. It leaves nothing behind."
      - "`mv photo.jpg pictures/`"
    solution: mv ~/files/photo.jpg ~/files/pictures/

  - id: clean
    title: Delete the temp files
    instructions: |
      Delete **all** the `.tmp` files using **one** command with a wildcard.
      Preview first with `ls *.tmp`. Make sure nothing else matches!
    checks:
      - type: script.custom
        title: No .tmp files left
        script: |
          ! ls ~/files/*.tmp >/dev/null 2>&1
        fail: "Some .tmp files are still there. Run `ls *.tmp` to see them."
      - type: file.exists
        path: ~/files/config.ini
        title: config.ini survived
        fail: "config.ini is gone! Your pattern matched too much. Restart the lab and preview with `ls` first."
    hints:
      - "`*` matches any characters. What pattern matches every name ending in .tmp?"
      - "`ls *.tmp` to preview, then `rm *.tmp`"
    solution: rm -f ~/files/*.tmp

  - id: edit
    title: Turn on debug mode
    instructions: |
      Open `config.ini` in **nano** and change `debug = false` to `debug = true`.
      Save with **Ctrl+O**, then **Enter**, and exit with **Ctrl+X**.
    checks:
      - type: file.contains
        path: ~/files/config.ini
        pattern: '^debug = true$'
        title: debug is true
        fail: "config.ini doesn't have `debug = true` yet. Open it with `nano config.ini`. Did you save with Ctrl+O?"
      - type: file.contains
        path: ~/files/config.ini
        pattern: '^port = 8080$'
        title: port is unchanged
        fail: "The `port = 8080` line changed. Only edit the debug line."
    hints:
      - "`nano config.ini`, then use the arrow keys to reach `false`."
      - "Delete `false`, type `true`, then Ctrl+O, Enter, Ctrl+X."
    solution: sed -i 's/^debug = false$/debug = true/' ~/files/config.ini
```

---

## 5. Quiz 2.3: Managing files

```yaml
passScore: 70
maxAttempts: null
shuffleQuestions: true
showAnswers: true
questions:
  - type: single
    prompt: "After running `mv report.txt archive/`, where is `report.txt`?"
    options: ["In both the current folder and `archive/`", "Only in `archive/`", "It was deleted", "Only in the current folder"]
    correct: [1]
    explanation: "`mv` moves: the file ends up in `archive/` and nothing is left behind. `cp` would leave two copies."

  - type: single
    prompt: "What does the `-p` in `mkdir -p a/b/c` do?"
    options: ["Makes the folder private", "Creates any missing parent folders, and doesn't error if it exists", "Prints the path after creating it", "Prompts before creating"]
    correct: [1]
    explanation: "`-p` (parents) creates `a` and `a/b` if needed, and is silent if `a/b/c` already exists. That makes it safe to run twice."

  - type: multiple
    prompt: "A folder `old/` contains files. Which commands delete it? Select all that apply."
    options: ["`rmdir old`", "`rm -r old`", "`rm old`", "`rm -rf old`"]
    correct: [1, 3]
    explanation: "Folders with contents need `-r` (recursive). `rmdir` only removes **empty** folders, and plain `rm` refuses to remove a directory."

  - type: code_output
    prompt: "What does this print?"
    code: |
      mkdir demo
      touch demo/a.txt demo/b.txt
      cp demo/a.txt demo/c.txt
      ls demo | wc -l
    codeLanguage: bash
    accepted: ["3"]
    explanation: "`touch` makes two files and `cp` adds a third, so `wc -l` counts 3 lines of `ls` output."

  - type: single
    prompt: "You're editing in **nano**. How do you save the file?"
    options: ["Ctrl+S", "Ctrl+O, then Enter", "Esc, then `:wq`", "Ctrl+Q"]
    correct: [1]
    explanation: "Ctrl+O means *write Out*. Press Enter to confirm the file name. `:wq` is vim, not nano."
```
