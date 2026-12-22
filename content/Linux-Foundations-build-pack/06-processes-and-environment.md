# Section 6: Processes and environment

> Items: **6.1** Article · **6.2** Lab `linux-processes` · **6.3** Quiz
> Section description: See what's running, stop it, and control how the shell finds programs.

---

## 1. Video script: "What's running, and how the shell finds it" (≈7 min)

### Audience snapshot

| | |
| --- | --- |
| **They already know** | Running commands, pipes, `grep`, permissions and `chmod +x`, `./script.sh`. They know Task Manager or Activity Monitor from their own OS. |
| **Cover most** | (1) A process is a running program with a **PID**. (2) `ps aux`, `pgrep`, and `top` (just to look). (3) `&` for background, `jobs`, `fg`, and Ctrl+C vs Ctrl+Z. (4) `kill PID` (TERM) vs `kill -9` (KILL) as a last resort. (5) Environment variables: `echo $HOME`, `export`. (6) **PATH**: why `ls` works but `deploy.sh` needs `./`, and how to add a folder to PATH permanently in `~/.bashrc`. |
| **Ignore for now** | systemd and services (one slide: "on real servers, long-running programs are managed by systemd; that's a later course"), nice/renice, cgroups, `/proc` internals, process states beyond running/sleeping/stopped, `nohup`/`disown` details, `env` vs `set` differences. |
| **How to explain** | **Processes = a kitchen's order tickets.** Each order has a ticket number (PID). `ps` is looking at the ticket rail. `kill` is politely asking the cook to stop (TERM); `kill -9` is pulling the plug. **PATH = the speed-dial list.** When you type `ls`, the shell checks a list of folders in order, stopping at the first match. `./` means "don't use speed dial; it's right here". Show `which ls` and `echo $PATH` split on colons. |
| **Tone** | Hands-on and a little "behind the scenes". |

### Script

| Time | On screen | Narration |
| --- | --- | --- |
| 0:00 | Title card | "Two behind-the-scenes ideas today: processes, meaning what's running, and the environment, meaning how the shell finds and configures things." |
| 0:15 | `ps` then `ps aux \| head` | "Every running program is a **process**, and each one gets a number: its PID. `ps aux` shows all of them: who started it, its CPU use, and the command." |
| 0:50 | `top` (press `q` after 5s) | "`top` is the live version, like Task Manager. Press `q` to quit." |
| 1:10 | `sleep 300` → stuck; Ctrl+C | "Some commands take a while. While one runs, your prompt is busy. Ctrl+C asks it to stop." |
| 1:35 | `sleep 300 &`, `jobs` | "Add an ampersand to run it in the **background**. You get your prompt back right away, and `jobs` lists what's running in the background." |
| 2:00 | `fg`, Ctrl+Z, `bg`, `jobs` | "`fg` brings it to the front. Ctrl+Z *pauses* it, which is different from stopping it. `bg` resumes it in the background." |
| 2:30 | `pgrep -a sleep`, `kill <PID>`, `jobs` | "To stop a process you don't have a job number for, find its PID with `pgrep` and use `kill`. Despite the name, `kill` sends a polite 'please finish up' signal called TERM." |
| 3:05 | Card: TERM vs KILL | "If something ignores that, `kill -9` sends KILL. That one can't be ignored, but the program gets no chance to save or clean up. Use it last." |
| 3:30 | `echo $HOME`, `echo $USER`, `env \| head` | "Now the environment. These dollar-sign names are **environment variables**: settings every program can read. `$HOME` is your home folder." |
| 4:00 | `NAME=Ravi; bash -c 'echo $NAME'` (blank) then `export NAME=Ravi; bash -c 'echo $NAME'` | "A plain variable stays in your shell. `export` passes it down to programs you start." |
| 4:35 | `which ls`, `echo $PATH \| tr ':' '\n'` | "So how does the shell find `ls`? It checks each folder in `PATH`, in order. `ls` lives in `/usr/bin`, which is on the list." |
| 5:05 | `hello` → not found; `./hello` works | "Our own script isn't in any of those folders, so typing its name fails. `./` means: skip the search, it's right here." |
| 5:30 | `mkdir ~/tools; mv hello ~/tools/; export PATH="$HOME/tools:$PATH"; hello` | "To make your own commands, put them in a folder and add that folder to PATH. Now `hello` works from anywhere…" |
| 5:55 | Open a new terminal → `hello` fails | "…until you open a new terminal. `export` only lasts for this session." |
| 6:15 | `echo 'export PATH="$HOME/tools:$PATH"' >> ~/.bashrc` | "To make it permanent, add the line to `~/.bashrc`, the file Bash runs every time it starts. Notice I used `$HOME`, not tilde: tilde doesn't expand inside quotes." |
| 6:40 | Outro | "In the lab you'll start a background worker, stop it by PID, and install your own command on your PATH." |

**Recording notes:** use two terminal tabs for the "new terminal" moment.

---

## 2. Article 6.1: Processes, signals and PATH

- **title:** Processes, signals and PATH
- **summary:** What's running, how to stop it, and how the shell finds commands.
- **estimated_minutes:** 14 · **required:** true · **is_preview:** false

<!-- BLOCK type=markdown -->
````markdown
Every command you run becomes a **process**. In this section you'll learn to see processes, send them to the background, and stop them cleanly. You'll also learn how **environment variables**, especially `PATH`, decide which program runs when you type a name.
````

<!-- BLOCK type=video provider=file url=https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/linux-foundations/videos/2e580863-v6-whats-running-and-how-the-shell-finds-it.mp4 title="What's running, and how the shell finds it" -->

<!-- BLOCK type=markdown -->
````markdown
## Seeing processes

| Command | What it shows |
| --- | --- |
| `ps` | Processes in this terminal |
| `ps aux` | **All** processes: user, PID, CPU, memory, command |
| `ps aux \| grep sleep` | Find processes by name |
| `pgrep -a sleep` | PID and command line of matching processes |
| `top` | Live view, refreshing (press `q` to quit) |

Each process has a **PID** (process id), a unique number you use to control it.

## Foreground, background and jobs

| Action | What it does |
| --- | --- |
| `cmd &` | Start `cmd` in the **background**; you get your prompt back |
| `jobs` | List this shell's background jobs |
| `fg` | Bring the most recent job to the **foreground** |
| **Ctrl+C** | Stop the foreground program (sends INT) |
| **Ctrl+Z** | **Pause** the foreground program (it's still there!) |
| `bg` | Resume a paused job in the background |
````

<!-- BLOCK type=interactive slug=process-signals width=wide aspect=16/9 title="Process control room" caption="Start processes, move them between foreground and background, and send signals. Watch how each one reacts." props={"mode":"tasks"} -->

<!-- BLOCK type=markdown -->
````markdown
## Stopping processes: signals

`kill` sends a **signal** to a PID. Despite the name, the default is a polite request.

| Command | Signal | Meaning |
| --- | --- | --- |
| `kill 1234` | TERM (15) | "Please finish up and exit." The program can save and clean up |
| `kill -9 1234` | KILL (9) | Stopped immediately by the kernel. No cleanup, can't be ignored |
| `pkill -f worker` | TERM | Signal every process whose command line matches `worker` |
| Ctrl+C | INT (2) | Interrupt the foreground program |
| Ctrl+Z | TSTP | Pause the foreground program |
````

<!-- BLOCK type=callout tone=warning title="kill -9 is a last resort" -->
````markdown
Reach for plain `kill` first and give it a few seconds. `kill -9` can leave half-written files and stale lock files behind, because the program never gets a chance to tidy up.
````

<!-- BLOCK type=markdown -->
````markdown
## Environment variables

Environment variables are named settings that every program can read:

```bash
echo $HOME      # /home/user
echo $USER      # user
echo $PATH      # where the shell looks for commands
env             # list them all
```

```bash
GREETING=hi                    # a shell variable: only this shell sees it
export GREETING=hi             # exported: programs you start can see it too
```

## PATH: how the shell finds commands

When you type `ls`, the shell searches each folder listed in `$PATH`, **left to right**, and runs the first `ls` it finds:

```bash
echo $PATH | tr ':' '\n'       # one folder per line
which ls                       # /usr/bin/ls
```

Your own scripts usually aren't in any of those folders, which is why you run them with `./script.sh`: the `./` says "this exact file, right here", skipping the search.

### Adding your own folder to PATH

```bash
mkdir -p ~/tools
mv hello ~/tools/
chmod +x ~/tools/hello
export PATH="$HOME/tools:$PATH"    # works now, in this terminal only
```

To make it **permanent**, add that `export` line to `~/.bashrc`, which Bash runs every time a new terminal starts:

```bash
echo 'export PATH="$HOME/tools:$PATH"' >> ~/.bashrc
```
````

<!-- BLOCK type=callout tone=warning title="Use $HOME, not ~, inside quotes" -->
````markdown
`export PATH="~/tools:$PATH"` looks right but **doesn't work**: `~` isn't expanded inside double quotes, so the shell looks for a folder literally named `~`. Use `$HOME/tools` instead.
````

<!-- BLOCK type=callout tone=info title="What about services?" -->
````markdown
On real servers, long-running programs (web servers, databases) are managed by **systemd** with commands like `systemctl status nginx`. Our browser sandbox doesn't run systemd, so you'll meet it in a later course. The ideas (processes, PIDs and signals) are exactly the same.
````

<!-- BLOCK type=markdown -->
````markdown
## In the next lab you'll…

Start a background worker, record its PID, stop it with `kill`, read environment variables, and install your own `hello` command on your `PATH`, permanently.
````

---

## 3. Interactive animation spec: `process-signals`

| Field | Value |
| --- | --- |
| **slug** | `process-signals` |
| **title** | Process control room |
| **description** | A terminal on the left and a "process table" of animated cards on the right. Commands spawn processes with PIDs, move them between foreground and background, pause them, and send TERM or KILL with distinct animations. |
| **default_aspect** | `16/9` |
| **packages** | `motion` |

### Learning goal

PIDs are handles. `&` frees the prompt. Ctrl+Z pauses rather than stops. TERM lets a process clean up, while KILL doesn't.

### Layout

- **Left (50%): the terminal.** It has a prompt, input and history. The prompt **greys out and shows a spinner** while a foreground process is running, making "blocked prompt" tangible.
- **Right (50%): the process table.** Each process is a card with its PID (big), command, state badge (`running` green pulse, `stopped` amber, `sleeping` blue) and a `fg`/`bg` lane. The two lanes are "Foreground (one at a time)" and "Background".
- **Quick buttons** (also typeable): `Ctrl+C`, `Ctrl+Z`.
- **Reset** button.

### Props

```json
{
  "mode": "explore",
  "programs": {
    "sleep": { "handlesTerm": true, "cleanupMs": 0 },
    "worker.sh": { "handlesTerm": true, "cleanupMs": 900, "cleanupText": "saving progress… done" },
    "stubborn": { "handlesTerm": false }
  },
  "tasks": [
    { "prompt": "Start worker.sh in the background", "expect": "bg-running:worker.sh" },
    { "prompt": "Stop worker.sh politely", "expect": "terminated:worker.sh" },
    { "prompt": "Get rid of stubborn (it ignores TERM)", "expect": "killed:stubborn" }
  ]
}
```

### Supported commands

`sleep N`, `./worker.sh`, `./stubborn`, each with optional `&`. Also `jobs`, `fg`, `bg`, `ps`, `pgrep NAME`, `kill PID`, `kill -9 PID`, `kill -TERM PID`, `kill -KILL PID`, `pkill NAME`, and the Ctrl+C / Ctrl+Z buttons. PIDs start at 4211 and increment by a random 1–7.

### Animations

| Event | Animation |
| --- | --- |
| Spawn | The card pops in (scale 0.8 → 1) with its PID counting up from 0. |
| `&` | The card drops into the Background lane, and the prompt is released (the spinner fades). |
| Ctrl+Z | The card freezes: the pulse stops, the badge changes to amber `stopped`, and a ⏸ icon appears. |
| `bg` / `fg` | The card slides between lanes. |
| TERM to a cooperative process | A yellow envelope flies from the terminal to the card. The card shows "cleaning up…" with a progress bar for `cleanupMs`, then fades gracefully. |
| TERM to `stubborn` | The envelope bounces off and the card shakes: "ignored TERM". |
| KILL | A red bolt hits the card, which shatters instantly. The caption reads "no cleanup: progress lost". |
| Ctrl+C | An INT envelope goes to the foreground card. |
| `kill` with a bad PID | `bash: kill: (9999) - No such process` |

### Session outcomes

| Outcome | When | correct |
| --- | --- | --- |
| `task-<n>-done` | A task is satisfied | true; `complete()` after all |
| `used-kill9-first` | KILL was sent to a cooperative process without trying TERM | false |
| `ctrl-z-not-stop` | The learner pressed Ctrl+Z, then tried to start the same task again | false (feedback: "Ctrl+Z only paused it. Check `jobs`.") |

### Acceptance

- `./worker.sh` (no `&`) blocks the prompt until Ctrl+C or Ctrl+Z.
- `kill <pid>` on worker shows the cleanup bar; `kill -9` shatters it.
- The `aria-live` region announces "Process 4213 worker.sh stopped (paused)".

---

## 4. Lab 6.2: `linux-processes`

<!-- FILE labs/linux-processes/lab.yaml -->
```yaml
apiVersion: labs/v1
kind: Lab
metadata:
  slug: linux-processes
  title: Process control
  description: Start a background worker, find its PID, stop it with kill, read environment variables, and add your own command to PATH.
  tags: [linux, processes, environment, path]
  difficulty: beginner
  estimatedMinutes: 20
runtime:
  type: terminal
  image: linux-git
  limits: { idleTimeoutMinutes: 30 }
init:
  - run: |
      rm -rf ~/proc ~/tools
      mkdir -p ~/proc
      printf '#!/bin/bash\nwhile true; do sleep 1; done\n' > ~/proc/worker.sh
      chmod +x ~/proc/worker.sh
      printf '#!/bin/bash\necho "hello from my own command"\n' > ~/proc/hello
      touch ~/.bashrc
      sed -i '/\/tools/d' ~/.bashrc
ui:
  cwd: /home/user/proc
  cheatsheet:
    - title: See
      items:
        - { cmd: ps aux, desc: "Every process" }
        - { cmd: pgrep -af worker, desc: "PID + command of matches" }
        - { cmd: jobs, desc: "This shell's background jobs" }
    - title: Control
      items:
        - { cmd: cmd &, desc: "Run in the background" }
        - { cmd: kill PID, desc: "Ask a process to stop (TERM)" }
        - { cmd: kill -9 PID, desc: "Force stop (last resort)" }
    - title: Environment
      items:
        - { cmd: echo $HOME, desc: "Print a variable" }
        - { cmd: echo $PATH, desc: "Where commands are searched" }
        - { cmd: "export PATH=\"$HOME/tools:$PATH\"", desc: "Add a folder to PATH" }
steps:
  - id: look
    title: Look at what's running
    instructions: |
      See which processes exist right now. Note the **PID** column.
      `top` refreshes live. Press `q` to leave it.
    cmds: [ps, ps aux | head, top -b -n 1 | head -15]

  - id: background
    title: Start a background worker
    instructions: |
      `worker.sh` runs forever. Start it **in the background** so you keep your prompt.
      Start it **once** only.
    checks:
      - type: process.running
        name: '[w]orker\.sh'
        title: worker.sh is running
        fail: "worker.sh isn't running. Start it with `./worker.sh &`. The & puts it in the background."
    hints:
      - "Running `./worker.sh` alone blocks your prompt. Press Ctrl+C if that happens."
      - "End a command with `&` to run it in the background."
      - "`./worker.sh &`"
    solution: cd ~/proc && (./worker.sh >/dev/null 2>&1 &)

  - id: pid
    title: Record its PID
    instructions: |
      Find the **PID** of the worker and save just that number to **`~/proc/worker.pid`**.
    checks:
      - type: script.custom
        title: worker.pid holds the worker's PID
        script: |
          f=~/proc/worker.pid
          [ -f "$f" ] || { echo "worker.pid not found"; exit 1; }
          got=$(tr -d ' \n' < "$f")
          pgrep -f '[w]orker\.sh' | grep -qx "$got"
        fail: "worker.pid doesn't match a running worker's PID. Use `pgrep -f worker.sh` and save the number with `>`."
    hints:
      - "`pgrep -f worker.sh` prints matching PIDs."
      - "`pgrep -f worker.sh > worker.pid`"
    solution: pgrep -f '[w]orker\.sh' | head -1 > ~/proc/worker.pid

  - id: stop
    title: Stop the worker politely
    instructions: |
      Stop the worker using **`kill`** with its PID (plain `kill`, not `-9`).
      Give it a second, then check that it's gone with `pgrep -f worker.sh` or `jobs`.
    checks:
      - type: script.custom
        title: worker.sh is no longer running
        script: |
          ! pgrep -f '[w]orker\.sh' >/dev/null
        fail: "worker.sh is still running. Find its PID with `pgrep -f worker.sh` and run `kill <PID>`."
    hints:
      - "You saved the PID in worker.pid."
      - "`kill $(cat worker.pid)`"
    solution: pkill -f '[w]orker\.sh'; sleep 2

  - id: env
    title: Read an environment variable
    instructions: |
      Save the value of the **`HOME`** variable into **`~/proc/home.txt`**.
    checks:
      - type: file.equals
        path: ~/proc/home.txt
        content: /home/user
        title: home.txt holds $HOME
        fail: "home.txt should contain your home folder path. Variables are read with a `$`: try `echo $HOME`."
    hints:
      - "`echo $HOME` prints it."
      - "`echo $HOME > home.txt`"
    solution: echo "$HOME" > ~/proc/home.txt

  - id: path
    title: Install your own command
    instructions: |
      Make `hello` a real command you can run from **anywhere** by typing just `hello`:

      1. Create the folder **`~/tools`** and move `~/proc/hello` into it.
      2. Make it executable.
      3. Add `~/tools` to your `PATH` **permanently** by appending an `export` line to
         **`~/.bashrc`**. Use `$HOME/tools`, not `~/tools`, inside quotes.
      4. Run `source ~/.bashrc`, then `cd /` and type `hello`.
    checks:
      - type: file.mode
        path: ~/tools/hello
        mode: "+x"
        title: ~/tools/hello exists and is executable
        fail: "~/tools/hello is missing or not executable. `mkdir -p ~/tools`, `mv ~/proc/hello ~/tools/`, then `chmod +x ~/tools/hello`."
      - type: file.contains
        path: ~/.bashrc
        pattern: 'PATH=.*(\$HOME|\$\{HOME\}|/home/user)/tools'
        title: ~/.bashrc adds ~/tools to PATH
        fail: "~/.bashrc doesn't add your tools folder to PATH. Append: export PATH=\"$HOME/tools:$PATH\"  (use $HOME, not ~)."
      - type: command.output_matches
        run: "bash -ic 'hello' 2>/dev/null"
        pattern: "hello from my own command"
        title: A new shell finds hello
        fail: "A fresh shell can't find `hello`. Check the export line in ~/.bashrc with `tail ~/.bashrc`."
    hints:
      - "`mkdir -p ~/tools && mv ~/proc/hello ~/tools/ && chmod +x ~/tools/hello`"
      - "Single quotes stop `$HOME` from expanding when you write the line, which is what you want."
      - "`echo 'export PATH=\"$HOME/tools:$PATH\"' >> ~/.bashrc`"
    solution: |
      mkdir -p ~/tools && mv ~/proc/hello ~/tools/ && chmod +x ~/tools/hello
      echo 'export PATH="$HOME/tools:$PATH"' >> ~/.bashrc
```

> **Notes for testing**
> - Process patterns use `[w]orker\.sh` so `pgrep -f` doesn't match the check script's own command line. Keep this trick if you edit the checks.
> - The last check (`bash -ic 'hello'`) depends on the image's `~/.bashrc` not exiting early for this interactive shell. If it's flaky in the real VM, **delete that one check**; the other two still prove the step.

---

## 5. Quiz 6.3: Processes and PATH

```yaml
passScore: 70
maxAttempts: null
shuffleQuestions: true
showAnswers: true
questions:
  - type: single
    prompt: "Which signal does plain `kill 1234` send?"
    options: ["KILL (9): stop immediately", "TERM (15): ask the process to finish up and exit", "STOP: pause the process", "HUP (1): hang up"]
    correct: [1]
    explanation: "The default is TERM, a polite request the program can handle to save and clean up. `kill -9` sends KILL."

  - type: single
    prompt: "What does the `&` do in `sleep 100 &`?"
    options: ["Runs `sleep` twice", "Runs it in the background so you get your prompt back immediately", "Runs it as root", "Runs it only if the previous command succeeded"]
    correct: [1]
    explanation: "A trailing `&` starts the command in the background. `&&` (two ampersands) is the 'only if it succeeded' operator."

  - type: code_output
    prompt: "What does this print?"
    code: |
      export NAME=Ravi
      bash -c 'echo $NAME'
    codeLanguage: bash
    accepted: ["Ravi"]
    explanation: "`export` passes the variable to child processes, so the new `bash` sees it. Without `export` it would print an empty line."

  - type: single
    prompt: "Why doesn't `export PATH=\"~/tools:$PATH\"` let you run commands from `~/tools`?"
    options: ["PATH can only contain system folders", "`~` isn't expanded inside double quotes, so the shell looks for a folder literally named `~`", "You must reboot first", "Folders in PATH must end with a slash"]
    correct: [1]
    explanation: "Tilde expansion doesn't happen inside quotes. Use `$HOME/tools`, which does expand."

  - type: multiple
    prompt: "Which commands help you find the PID of a process running `worker.sh`? Select all that apply."
    options: ["`pgrep -f worker.sh`", "`ps aux | grep worker`", "`kill worker.sh`", "`echo $PATH`"]
    correct: [0, 1]
    explanation: "`pgrep -f` prints matching PIDs; `ps aux | grep` shows the process lines, including the PID column. `kill` needs a PID (or use `pkill`), and PATH is unrelated."
```
