# Section 3: Redirection and pipes

> Items: **3.1** Article · **3.2** Lab `linux-pipes` · **3.3** Quiz
> Section description: Send output where you want it, and chain commands together.

---

## 1. Video script: "Plumbing for your terminal" (≈6 min)

### Audience snapshot

| | |
| --- | --- |
| **They already know** | Navigation, file management, `cat`, `ls`. They used `pwd > file` once in Lab 1 without fully understanding it. |
| **Cover most** | (1) Every command has three streams: **stdin, stdout, stderr**. (2) `>` overwrites vs `>>` appends. This is the #1 source of lost data. (3) `2>` for errors, and `2>/dev/null` to hide them. (4) `\|` connects stdout to the next command's stdin. (5) `wc -l`, `head` and `less` as pipe endings. |
| **Ignore for now** | File descriptor numbers beyond 0/1/2, `2>&1` ordering subtleties (mention `&>` only), here-docs, process substitution, `xargs`, named pipes, `tee` (one quick mention is fine). |
| **How to explain** | **Plumbing.** Each command is a machine with one input pipe (stdin) and two output pipes: a normal one (stdout) and a red "problems" one (stderr). By default both outputs drain onto your screen. `>` reroutes the normal pipe into a bucket (a file), **emptying the bucket first**. `>>` pours into the bucket on top. `\|` welds one machine's output pipe to the next machine's input. Draw it once, then keep the diagram on the right third of the screen. |
| **Tone** | "Aha" energy. This is the moment the command line clicks for people. |

### Script

| Time | On screen | Narration |
| --- | --- | --- |
| 0:00 | Title card | "Today's the day the command line clicks. You'll learn to plug commands into files, and into each other." |
| 0:15 | Machine diagram: stdin in, stdout and stderr out | "Every command is like a little machine with one pipe going in, called standard input, and two pipes coming out: standard output for results, and standard error for problems. Both outputs normally drain onto your screen." |
| 0:50 | `ls /etc > etc.txt`, `cat etc.txt \| head` | "The greater-than sign reroutes standard output into a file. Nothing appears on screen; it all went into `etc.txt`." |
| 1:20 | `echo one > f.txt`, `echo two > f.txt`, `cat f.txt` | "Careful: a single `>` **empties the file first**. Watch: one, then two… and `one` is gone." |
| 1:50 | `echo three >> f.txt`, `cat f.txt` | "Two greater-thans **append**: they add to the end. Single overwrites, double appends. Remember that and you'll save yourself real pain." |
| 2:20 | `ls /nope > out.txt` → error still on screen | "But wait: this error still showed up on screen. Why? Errors travel on the *other* pipe, standard error, and we only redirected the normal one." |
| 2:45 | `ls /nope 2> errors.txt`, `cat errors.txt` | "Standard error is pipe number 2, so `2>` captures it. And `2>/dev/null` sends errors into a black hole: handy for hiding noise." |
| 3:15 | `ls /etc /nope &> all.txt` | "Want both in one file? `&>` grabs both pipes." |
| 3:35 | Pipe diagram: two machines welded | "Now the best part. The vertical bar, the **pipe**, takes one command's output and feeds it into the next command's input. No temporary files." |
| 4:00 | `ls /etc \| wc -l` | "How many things are in `/etc`? `ls` lists them, `wc -l` counts lines. Pipe them together: one answer." |
| 4:30 | `ls /etc \| grep conf`, then `ls /etc \| grep conf \| wc -l` | "Chain as many as you like. List, keep only names with `conf`, count them. Each command does one small job." |
| 5:00 | `cat /etc/passwd \| less` | "Long output? Pipe it into `less` to scroll, and press `q` to leave." |
| 5:20 | Recap card: `>` `>>` `2>` `\|` | "Recap: `>` overwrites, `>>` appends, `2>` grabs errors, and the pipe chains commands." |
| 5:45 | Outro | "In the lab you'll save, append, catch errors, and build your first pipeline." |

**Recording notes:** keep the plumbing diagram as a persistent overlay. Colour stderr red everywhere.

---

## 2. Article 3.1: Streams, redirection and pipes

- **title:** Streams, redirection and pipes
- **summary:** stdin, stdout, stderr, `>`, `>>`, `2>` and `|`.
- **estimated_minutes:** 12 · **required:** true · **is_preview:** false

<!-- BLOCK type=markdown -->
````markdown
So far, every command has printed its results on the screen. In this section you'll **redirect** output into files and **pipe** it into other commands. This is the idea that makes the Linux command line so powerful: small tools, snapped together.
````

<!-- BLOCK type=video provider=file url=https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/linux-foundations/videos/06c05312-v3-plumbing-for-your-terminal.mp4 title="Plumbing for your terminal" -->

<!-- BLOCK type=markdown -->
````markdown
## Three streams

Every command gets three connections, called **streams**:

| # | Name | Normally connected to | Used for |
| --- | --- | --- | --- |
| 0 | **stdin** (standard input) | Your keyboard | Data going in |
| 1 | **stdout** (standard output) | Your screen | Normal results |
| 2 | **stderr** (standard error) | Your screen | Error messages |

stdout and stderr both show up on the screen, so they *look* the same, but they're separate pipes. You can send them to different places.
````

<!-- BLOCK type=interactive slug=stream-plumbing width=wide aspect=16/9 title="Plumbing playground" caption="Pick an operator and watch where stdout (blue) and stderr (red) flow." props={"scenario":"redirect"} -->

<!-- BLOCK type=markdown -->
````markdown
## Redirection

| Syntax | What it does |
| --- | --- |
| `cmd > file` | Send stdout to `file`. **Empties the file first** |
| `cmd >> file` | Send stdout to the **end** of `file` (append) |
| `cmd 2> file` | Send stderr to `file` |
| `cmd 2>/dev/null` | Throw errors away (`/dev/null` is a black hole) |
| `cmd &> file` | Send **both** stdout and stderr to `file` |
| `cmd < file` | Use `file` as stdin |

```bash
date > log.txt          # log.txt now has one line
date >> log.txt         # ...now two lines
ls /etc /nope 2> errors.txt   # the listing shows, the error is saved
```
````

<!-- BLOCK type=callout tone=warning title="The classic mistake: > instead of >>" -->
````markdown
`echo "new entry" > journal.txt` **wipes** everything that was in `journal.txt`. If you meant to add a line, use `>>`.

Also: `sort data.txt > data.txt` leaves you with an **empty file**, because the shell empties `data.txt` *before* `sort` gets to read it. Write to a new file instead.
````

<!-- BLOCK type=markdown -->
````markdown
## Pipes

The pipe `|` connects one command's **stdout** to the next command's **stdin**:

```bash
ls /etc | wc -l                  # how many entries in /etc?
ls /etc | grep conf              # only names containing "conf"
ls /etc | grep conf | wc -l      # ...and count them
cat /etc/passwd | less           # scroll through long output
```

Read a pipeline left to right: *list → filter → count*. Each command does one small job.

### Handy pipeline endings

| Command | What it does with its input |
| --- | --- |
| `wc -l` | Count lines |
| `head -n 5` | Keep the first 5 lines |
| `tail -n 5` | Keep the last 5 lines |
| `less` | Scroll through it (`q` to quit) |
| `grep word` | Keep only lines containing `word` |
| `tee file` | Save a copy to `file` **and** pass it on |
````

<!-- BLOCK type=callout tone=info title="Pipes only carry stdout" -->
````markdown
Errors (stderr) skip the pipe and still land on your screen. That's usually what you want: you see problems even in the middle of a pipeline.
````

<!-- BLOCK type=callout tone=tip -->
````markdown
Build pipelines one piece at a time. Run `ls /etc`, then add `| grep conf`, then add `| wc -l`. Press **↑** to bring back the last command and extend it.
````

<!-- BLOCK type=markdown -->
````markdown
## In the next lab you'll…

Save a listing to a file, append to a notes file without wiping it, capture an error message, and build a pipeline that counts config files in `/etc`.
````

---

## 3. Interactive animation spec: `stream-plumbing`

| Field | Value |
| --- | --- |
| **slug** | `stream-plumbing` |
| **title** | Plumbing playground |
| **description** | A command drawn as a machine with stdin, stdout (blue) and stderr (red) pipes. Choosing an operator re-routes the pipes and animates "data droplets" flowing to the screen, a file bucket, `/dev/null`, or the next command. |
| **default_aspect** | `16/9` |
| **packages** | `motion` |

### Learning goal

Make the separation of stdout and stderr visible, show that `>` empties the bucket before filling it while `>>` stacks, and show that `|` welds stdout (not stderr) to the next machine.

### Layout

- **Top bar:** an operator picker as segmented buttons: `none` · `>` · `>>` · `2>` · `2>/dev/null` · `&>` · `|`. Below it, the composed command, for example `ls /etc /nope > out.txt`.
- **Stage:** a machine box labelled with the command. The blue stdout pipe goes right and the red stderr pipe goes down-right. Destinations are a **Screen** panel (a mini terminal), a **Bucket** (`out.txt`) showing its lines, a **Black hole** (`/dev/null`), and a second machine (`wc -l`) for pipe mode.
- **Run** button and **Run again** button (to show overwrite vs append). **Reset** button.

### Props

```json
{
  "scenario": "redirect",
  "command": "ls /etc /nope",
  "stdout": ["hostname", "passwd", "hosts"],
  "stderr": ["ls: cannot access '/nope': No such file or directory"],
  "pipeTo": { "command": "wc -l", "output": ["3"] },
  "file": "out.txt"
}
```

`scenario: "pipe"` preselects `|`.

### Behaviour

| Operator | On Run |
| --- | --- |
| none | Blue and red droplets both flow to Screen. Lines appear, with stderr lines in red. |
| `>` | **First** the bucket "drains" (its lines fade out, the label flashes "emptied!"), then blue droplets fill it. Red still goes to Screen. |
| `>>` | Blue droplets stack on top of existing bucket lines. Pressing Run again doubles the lines. |
| `2>` | Red flows into the bucket; blue goes to Screen. |
| `2>/dev/null` | Red spirals into the black hole; blue goes to Screen. |
| `&>` | Both colours flow into the bucket. |
| `\|` | The stdout pipe animates "welding" to `wc -l`'s input. Blue droplets go in, and `wc -l`'s output (`3`) goes to Screen. Red **bypasses** the second machine and still goes to Screen (caption: "pipes carry stdout only"). |

Each droplet is a small circle tweened along an SVG path with motion. Stagger 80ms. The Run button is disabled during animation.

### Mini-challenge mode (`scenario: "challenge"`)

It shows a goal, for example "Save the listing, but hide the error" (answer `> out.txt 2>/dev/null`, supported as a combined selection: let the learner toggle stdout and stderr destinations independently in this mode), or "Add today's line without losing yesterday's" (`>>`).

### Session outcomes

| Outcome | When | correct |
| --- | --- | --- |
| `solved` | The chosen routing matches the challenge goal | true → `complete()` |
| `overwrote` | `>` used where `>>` was needed | false |
| `stderr-leaked` | The goal needed errors hidden, but red reached Screen | false |
| `wrong-stream` | `2>` used for stdout or vice versa | false |

### Acceptance

- Running `>` twice keeps exactly 3 lines; `>>` twice gives 6.
- In pipe mode, red never enters the second machine.
- `aria-live` describes each run: "stdout went to out.txt (emptied first). stderr went to the screen."

---

## 4. Lab 3.2: `linux-pipes`

<!-- FILE labs/linux-pipes/lab.yaml -->
```yaml
apiVersion: labs/v1
kind: Lab
metadata:
  slug: linux-pipes
  title: Plumbing practice
  description: Redirect output into files, append without overwriting, capture errors, and build a pipeline.
  tags: [linux, cli, redirection, pipes]
  difficulty: beginner
  estimatedMinutes: 15
runtime:
  type: terminal
  image: linux-git
  limits: { idleTimeoutMinutes: 30 }
init:
  - run: |
      rm -rf ~/pipes
      mkdir -p ~/pipes
      echo "first" > ~/pipes/notes.txt
ui:
  cwd: /home/user/pipes
  cheatsheet:
    - title: Redirection
      items:
        - { cmd: cmd > file, desc: "stdout to file (overwrite)" }
        - { cmd: cmd >> file, desc: "stdout to end of file (append)" }
        - { cmd: cmd 2> file, desc: "stderr to file" }
        - { cmd: cmd 2>/dev/null, desc: "Hide errors" }
    - title: Pipes
      items:
        - { cmd: a | b, desc: "a's output becomes b's input" }
        - { cmd: "... | wc -l", desc: "Count lines" }
        - { cmd: "... | grep word", desc: "Keep matching lines" }
steps:
  - id: explore
    title: Watch the streams
    instructions: |
      Run these and notice which output is a result and which is an error.
      Then look at `notes.txt`. It already has one line in it. Don't lose it!
    cmds: [ls /etc | head, ls /nope, cat notes.txt]

  - id: save
    title: Save a listing
    instructions: |
      Save the list of names in `/etc` into **`etc-list.txt`** (in `~/pipes`), instead of printing it.
    checks:
      - type: file.contains
        path: ~/pipes/etc-list.txt
        pattern: '^passwd$'
        title: etc-list.txt has the /etc listing
        fail: "etc-list.txt is missing or doesn't contain the /etc listing. Use `ls /etc > etc-list.txt`."
    hints:
      - "`>` sends a command's output into a file."
      - "`ls /etc > etc-list.txt`"
    solution: ls /etc > ~/pipes/etc-list.txt

  - id: append
    title: Append, don't overwrite
    instructions: |
      Add a line saying **second** to the end of `notes.txt`. The file must end up as:

      ```text
      first
      second
      ```

      If you accidentally wipe it, recreate it with `echo first > notes.txt` and try again.
    checks:
      - type: file.equals
        path: ~/pipes/notes.txt
        content: |
          first
          second
        title: notes.txt has both lines
        fail: "notes.txt should be exactly `first` then `second`. A single `>` wipes the file; `>>` appends. Check it with `cat notes.txt`."
    hints:
      - "One `>` overwrites. How many do you need to append?"
      - "`echo second >> notes.txt`"
    solution: echo second >> ~/pipes/notes.txt

  - id: errors
    title: Capture an error
    instructions: |
      Run `ls /does-not-exist` and save its **error message** into **`errors.txt`**.
      Nothing should be printed on screen when you do it.
    checks:
      - type: file.contains
        path: ~/pipes/errors.txt
        pattern: 'No such file or directory'
        fixed: true
        title: errors.txt holds the error
        fail: "errors.txt doesn't contain the error message. Errors travel on stream 2. Try `2>`."
    hints:
      - "`>` only catches stdout. Errors are on stderr: stream number 2."
      - "`ls /does-not-exist 2> errors.txt`"
    solution: ls /does-not-exist 2> ~/pipes/errors.txt || true

  - id: pipeline
    title: Build a pipeline
    instructions: |
      How many names in `/etc` **end with `.conf`**? Build a pipeline that lists `/etc`,
      keeps only names ending in `.conf`, and counts them. Save just the number in
      **`conf-count.txt`**.

      Tip: in `grep`, `\.conf$` means "a literal dot, then conf, at the end of the line".
    checks:
      - type: script.custom
        title: conf-count.txt has the right number
        script: |
          f=~/pipes/conf-count.txt
          [ -f "$f" ] || { echo "conf-count.txt not found"; exit 1; }
          got=$(tr -d ' \n' < "$f")
          want=$(ls /etc | grep -c '\.conf$')
          [ "$got" = "$want" ]
        fail: "conf-count.txt is missing or the number is wrong. Build it step by step: `ls /etc`, then add `| grep '\\.conf$'`, then add `| wc -l > conf-count.txt`."
    hints:
      - "Start with `ls /etc | grep '\\.conf$'` and look at the result."
      - "`wc -l` counts lines."
      - "`ls /etc | grep '\\.conf$' | wc -l > conf-count.txt`"
    solution: ls /etc | grep '\.conf$' | wc -l > ~/pipes/conf-count.txt
```

---

## 5. Quiz 3.3: Redirection

```yaml
passScore: 70
maxAttempts: null
shuffleQuestions: true
showAnswers: true
questions:
  - type: code_output
    prompt: "What does this print?"
    code: |
      echo one > f.txt
      echo two > f.txt
      cat f.txt
    codeLanguage: bash
    accepted: ["two"]
    explanation: "A single `>` empties the file before writing, so `one` is overwritten by `two`."

  - type: code_output
    prompt: "What does this print?"
    code: |
      echo one > f.txt
      echo two >> f.txt
      wc -l < f.txt
    codeLanguage: bash
    accepted: ["2"]
    explanation: "`>>` appends, so the file has two lines. `wc -l < f.txt` reads the file on stdin and prints just the count."

  - type: single
    prompt: "You run `ls /nope > out.txt`. Where does the error message go?"
    options: ["Into `out.txt`", "To the screen", "Nowhere, it's discarded", "Into `/dev/null`"]
    correct: [1]
    explanation: "`>` only redirects stdout. The error travels on stderr, which still goes to the screen. Use `2>` to capture it."

  - type: single
    prompt: "What does the `|` in `ls /etc | wc -l` do?"
    options: ["Runs both commands at the same time on the same file", "Sends the output of `ls` as the input of `wc -l`", "Runs `wc -l` only if `ls` succeeds", "Saves the output of `ls` to a file called `wc`"]
    correct: [1]
    explanation: "A pipe connects the stdout of the left command to the stdin of the right one."

  - type: multiple
    prompt: "Which commands send **both** normal output and errors into `all.txt`? Select all that apply."
    options: ["`cmd > all.txt 2>&1`", "`cmd &> all.txt`", "`cmd 2> all.txt`", "`cmd | all.txt`"]
    correct: [0, 1]
    explanation: "`&>` is Bash's shortcut for both streams. `> all.txt 2>&1` sends stdout to the file, then points stderr at the same place. `2>` only catches errors, and you can't pipe into a file name."
```
