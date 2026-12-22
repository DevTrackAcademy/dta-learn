# Section 8: Bash scripting basics

> Items: **8.1** Article · **8.2** Lab `bash-first-scripts` · **8.3** Quiz
> Section description: Turn commands you'd type into reusable scripts.

---

## 1. Video script: "Your first Bash scripts" (≈7 min)

### Audience snapshot

| | |
| --- | --- |
| **They already know** | Every command so far, `nano`, `chmod +x`, `./script`, PATH, environment variables (`$HOME`), redirection, pipes. Many know basic programming (variables, if, loops) from Python or JS. Some don't. |
| **Cover most** | (1) A script is just commands in a file, with a **shebang** `#!/bin/bash`, `chmod +x` and `./run`. (2) Variables: `name="Ravi"` with **no spaces**, and `"$name"` **in double quotes**. (3) Arguments `$1`, `$2`, `$#`, and a default with `${1:-world}`. (4) `if [ -f "$f" ]; then … fi`, plus common tests. (5) `for x in …; do … done` and `for i in $(seq 1 5)`. (6) Exit codes: `$?`, `exit 0`/`exit 1`, and `&&`/`\|\|`. (7) Command substitution `$(date)`. |
| **Ignore for now** | Arrays, functions (brief mention), `case`, `while read` loops (a capstone hint only), `[[ ]]` vs `[ ]` deep dive (say "`[ ]` is fine for now"), `set -euo pipefail` (one mention as a good habit), arithmetic beyond `$(( ))`, getopts, traps. |
| **How to explain** | **A recipe card.** You've been cooking by hand, one command at a time; a script writes the recipe down so anyone (or cron) can repeat it. If learners know Python, map each construct: `name = "x"` → `name="x"`; `print(f"Hi {name}")` → `echo "Hi $name"`; `sys.argv[1]` → `$1`. **Stress the two gotchas visually:** spaces around `=`, and spaces inside `[ ]`. Show the error message for each so learners recognise it later. |
| **Tone** | Empowering. "You're a programmer in Bash now." |

### Script

| Time | On screen | Narration |
| --- | --- | --- |
| 0:00 | Title card | "Everything you've typed so far can be written down and replayed. That's a script, and today you'll write three." |
| 0:15 | `nano hello.sh`: shebang + `echo "Hello"` | "A script is just commands in a file. The first line, the **shebang**, says which program runs it: `/bin/bash`." |
| 0:45 | `./hello.sh` → denied; `chmod +x`; `./hello.sh` | "Remember permissions? A new file isn't executable. `chmod +x`, then run it with `./`." |
| 1:10 | `name="Ravi"`, `echo "Hello, $name"` | "Variables: name, equals, value. **No spaces** around the equals sign. Read a variable with a dollar sign." |
| 1:30 | `name = "Ravi"` → `name: command not found` | "Add spaces and Bash thinks `name` is a command. Remember this error; you'll see it again." |
| 1:55 | Edit to `name="$1"`, run `./hello.sh Ravi` | "`$1` is the first argument you pass to the script, `$2` the second, and `$#` how many there are." |
| 2:25 | `name="${1:-world}"`, run with and without an arg | "`${1:-world}` means: use `$1`, or `world` if it's empty. Instant default." |
| 2:55 | `if [ -f "$1" ]; then echo exists; else echo missing; fi` | "Decisions: `if`, a test in square brackets, `then`, and `fi`, which is `if` backwards. `-f` means 'is a regular file'." |
| 3:30 | `if [-f "$1"]` → error | "The brackets need spaces inside. `[` is actually a command, so it needs space around it like any other." |
| 3:50 | Test cheat card: `-f -d -z -n = != -eq -lt -gt` | "Tests you'll use: `-f` file, `-d` directory, `-z` empty string, `=` for comparing text, `-eq` and `-lt` for comparing numbers." |
| 4:20 | `for f in *.txt; do echo "Found $f"; done` | "Loops: `for` each item, `do` something, `done`." |
| 4:45 | `for i in $(seq 1 5); do echo $i; done` | "`$( … )` runs a command and drops its output in place. `seq 1 5` gives one to five." |
| 5:10 | `ls /nope; echo $?`, `ls /; echo $?` | "Every command finishes with an **exit code**: 0 means success, and anything else means failure. `$?` holds the last one." |
| 5:35 | `exit 1` in a script; `./check.sh /nope && echo ok \|\| echo failed` | "Your scripts should do the same: `exit 0` when things went fine, `exit 1` when they didn't. Then others can chain them with `&&` and `\|\|`." |
| 6:05 | Card: quote your variables | "One golden rule: put variables in double quotes, `"$file"`. Otherwise a filename with a space breaks into two." |
| 6:30 | Outro | "In the lab you'll write a greeter, a counter, and a file checker that reports success with exit codes." |

**Recording notes:** use `nano` for editing on camera so it matches what learners use. Show a Python ↔ Bash comparison card at 1:10 for learners who code.

---

## 2. Article 8.1: Your first Bash scripts

- **title:** Your first Bash scripts
- **summary:** Shebangs, variables, arguments, if, for and exit codes.
- **estimated_minutes:** 16 · **required:** true · **is_preview:** false

<!-- BLOCK type=markdown -->
````markdown
A **script** is a text file full of commands you'd otherwise type by hand. Write it once, run it forever, and share it with your team or schedule it to run at night. Bash scripts glue the Linux world together.
````

<!-- BLOCK type=video provider=file url=https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/linux-foundations/videos/86c157aa-v8-your-first-bash-scripts.mp4 title="Your first Bash scripts" -->

<!-- BLOCK type=markdown -->
````markdown
## Anatomy of a script
````

<!-- BLOCK type=code language=bash filename=greet.sh -->
```bash
#!/bin/bash
# greet.sh: say hello to someone

name="${1:-world}"          # first argument, or "world" if none
echo "Hello, $name!"
```

<!-- BLOCK type=markdown -->
````markdown
| Line | Meaning |
| --- | --- |
| `#!/bin/bash` | The **shebang**: run this file with Bash. Must be the very first line |
| `# ...` | A comment: ignored by Bash |
| `name="..."` | Set a variable |
| `"$name"` | Use a variable |

Make it runnable, then run it:

```bash
chmod +x greet.sh
./greet.sh            # Hello, world!
./greet.sh Ravi       # Hello, Ravi!
```

## Variables

```bash
city="Pune"                 # NO spaces around =
echo "I live in $city"
today=$(date +%A)           # $( ) captures a command's output
echo "Today is $today"
count=$(( 3 + 4 ))          # $(( )) does arithmetic
```
````

<!-- BLOCK type=callout tone=warning title="The two classic gotchas" -->
````markdown
1. **No spaces around `=`**: `name = "x"` fails with `name: command not found`, because Bash thinks `name` is a command.
2. **Spaces inside `[ ]`**: `if [-f "$f"]` fails. Write `if [ -f "$f" ]`. `[` is actually a command, so it needs spaces like any other.
````

<!-- BLOCK type=markdown -->
````markdown
## Arguments

| Variable | Holds |
| --- | --- |
| `$1`, `$2`, … | The 1st, 2nd, … argument |
| `$#` | How many arguments were given |
| `$@` | All arguments |
| `$0` | The script's own name |
| `${1:-default}` | `$1`, or `default` if it's empty |
````

<!-- BLOCK type=interactive slug=bash-stepper width=wide aspect=16/9 title="Step through a script" caption="Step line by line and watch the variables, the condition and the exit code change. Try different arguments." props={"program":"check-file"} -->

<!-- BLOCK type=markdown -->
````markdown
## Decisions: `if`

```bash
if [ -f "$1" ]; then
  echo "exists"
else
  echo "missing"
fi
```

| Test | True when |
| --- | --- |
| `[ -f "$p" ]` | `$p` is a regular file |
| `[ -d "$p" ]` | `$p` is a directory |
| `[ -z "$s" ]` | `$s` is empty |
| `[ -n "$s" ]` | `$s` is not empty |
| `[ "$a" = "$b" ]` | Strings are equal (`!=` for not equal) |
| `[ "$n" -eq 5 ]` | Numbers are equal (`-ne`, `-lt`, `-le`, `-gt`, `-ge`) |
| `[ ! -f "$p" ]` | `!` negates any test |

## Loops: `for`

```bash
for fruit in apple banana cherry; do
  echo "I like $fruit"
done

for i in $(seq 1 5); do       # 1 2 3 4 5
  echo "$i"
done

for f in *.log; do            # every .log file here
  echo "Found $f"
done
```

## Exit codes

Every command ends with an **exit code**: `0` means success, and anything else means failure. `$?` holds the last one.

```bash
ls /           ; echo $?   # 0
ls /nope       ; echo $?   # 2 (failure)
```

Your scripts should report success or failure the same way:

```bash
if [ -f "$1" ]; then
  echo "exists"
  exit 0
else
  echo "missing"
  exit 1
fi
```

Then they combine with `&&` (run the next command only if this one succeeded) and `||` (only if it failed):

```bash
./check-file.sh /etc/passwd && echo "go ahead"
./check-file.sh /nope || echo "stop here"
```
````

<!-- BLOCK type=callout tone=tip title="Quote your variables" -->
````markdown
Always write `"$file"`, not `$file`. Without quotes, a value like `my notes.txt` is split into two words, `my` and `notes.txt`, and your script breaks on the first filename with a space.
````

<!-- BLOCK type=callout tone=info title="A good habit for later" -->
````markdown
Experienced scripters often start with `set -euo pipefail` under the shebang: stop on errors, on unset variables, and on failures inside pipes. You don't need it for this lab, but you'll see it everywhere.
````

<!-- BLOCK type=markdown -->
````markdown
## In the next lab you'll…

Write three scripts in `~/scripts`:

1. **greet.sh** greets the name you pass, or the world.
2. **count.sh** counts from 1 to 5 with a loop.
3. **check-file.sh** reports whether a path is a file, and returns exit code `0` or `1`.
````

---

## 3. Interactive animation spec: `bash-stepper`

| Field | Value |
| --- | --- |
| **slug** | `bash-stepper` |
| **title** | Step through a script |
| **description** | A tiny Bash "debugger": the script on the left with a current-line arrow, and on the right panels for arguments, variables, test evaluation, output and exit code. Learners step line by line and change arguments. |
| **default_aspect** | `16/9` |
| **packages** | `motion` |

### Learning goal

Make the invisible visible: what `$1` holds, how `${1:-world}` falls back, how `[ -f ]` evaluates to true or false, which branch runs, how loop variables change each iteration, and what `$?` ends up as.

### Layout

- **Left (55%): a code view** with line numbers and syntax colouring. The current line has an accent bar that animates between lines (motion layout). Branches not taken dim to 40% once the decision is known.
- **Right (45%), stacked:**
  - **Arguments:** editable chips (`$1`, `$2`) and a "Run as `./script.sh …`" preview.
  - **Variables:** a table of name and value. Changed values flash.
  - **Test:** when on an `if` line, it shows `[ -f "/etc/passwd" ]` → a file icon check → **true** (green) or **false** (red).
  - **Output:** a mini terminal.
  - **Exit code:** a big `$?` badge, 0 in green or non-zero in red.
- **Controls:** ⏮ Restart, ▶ Step, ⏩ Run to end, and a speed slider for Run.

### Props

```json
{
  "program": "check-file",
  "programs": {
    "greet": {
      "args": ["Ravi"],
      "lines": [
        "#!/bin/bash",
        "name=\"${1:-world}\"",
        "echo \"Hello, $name!\""
      ]
    },
    "count": {
      "args": [],
      "lines": [
        "#!/bin/bash",
        "for i in $(seq 1 5); do",
        "  echo \"$i\"",
        "done"
      ]
    },
    "check-file": {
      "args": ["/etc/passwd"],
      "fs": { "/etc/passwd": "f", "/etc": "d", "/home/user/notes.txt": "f" },
      "lines": [
        "#!/bin/bash",
        "if [ -f \"$1\" ]; then",
        "  echo \"exists\"",
        "  exit 0",
        "else",
        "  echo \"missing\"",
        "  exit 1",
        "fi"
      ]
    }
  },
  "allowSwitch": true
}
```

### Interpreter scope (deliberately tiny)

Implement only what these programs need: assignment with `${N:-default}`, `echo` with `$var` interpolation, `for v in $(seq A B)` and `for v in w1 w2`, `if [ -f|-d|-z|-n … ]` and `[ a = b ]`, `else`, `fi`, `exit N`, and `done`. Unknown syntax shows "not supported in this demo". Do **not** execute anything real.

### Behaviour

- **Step** advances one logical line. On `for`, the loop variable row updates with a counter badge "iteration 3 of 5". On `done`, the arrow animates back up to the loop body.
- On an `if` line, the Test panel animates evaluation: the variable substitution (`"$1"` → `"/etc/passwd"`), then a lookup in `fs`, then the result. The untaken branch dims.
- On `exit`, the `$?` badge pops in and the script ends ("Script finished: exit 1").
- Editing args resets execution. A dropdown "Try: `/etc/passwd`, `/etc`, `/nope`" shows that a directory isn't `-f`.
- **Predict mode** (optional prop `predict: true`): before each `if`, ask "Will this be true?" with Yes/No buttons, then reveal.

### Session outcomes

| Outcome | When | correct |
| --- | --- | --- |
| `predicted-right` | A prediction is correct | true |
| `predicted-wrong` | A prediction is wrong | false |
| `finished` | The script ran to the end at least once with two different args | true → `complete()` |

### Acceptance

- `greet` with no args prints `Hello, world!`; with `Ravi` it prints `Hello, Ravi!`.
- `check-file` with `/etc` takes the else branch and exits 1.
- `count` shows 5 iterations and the output `1..5`.
- Keyboard: Space/→ steps, R restarts. Reduced motion means no arrow tweening.

---

## 4. Lab 8.2: `bash-first-scripts`

<!-- FILE labs/bash-first-scripts/lab.yaml -->
```yaml
apiVersion: labs/v1
kind: Lab
metadata:
  slug: bash-first-scripts
  title: Write three scripts
  description: Write greet.sh (arguments and defaults), count.sh (a for loop) and check-file.sh (if tests and exit codes).
  tags: [bash, scripting, linux]
  difficulty: beginner
  estimatedMinutes: 25
runtime:
  type: terminal
  image: linux-git
  limits: { idleTimeoutMinutes: 45 }
shell:
  rc: "export EDITOR=nano"
init:
  - run: |
      rm -rf ~/scripts
      mkdir -p ~/scripts
      cat > ~/scripts/greet.sh <<'EOF'
      #!/bin/bash
      # TODO: greet the person named in the first argument.
      # With no argument, greet the world:
      #   ./greet.sh Ravi   ->  Hello, Ravi!
      #   ./greet.sh        ->  Hello, world!
      echo "TODO"
      EOF
      chmod +x ~/scripts/greet.sh
ui:
  cwd: /home/user/scripts
  cheatsheet:
    - title: Running
      items:
        - { cmd: nano file.sh, desc: "Edit (Ctrl+O Enter, Ctrl+X)" }
        - { cmd: chmod +x file.sh, desc: "Make it runnable" }
        - { cmd: ./file.sh arg, desc: "Run it with an argument" }
        - { cmd: "echo $?", desc: "Exit code of the last command" }
    - title: Syntax
      items:
        - { cmd: "name=\"${1:-world}\"", desc: "Argument with a default" }
        - { cmd: "for i in $(seq 1 5); do ...; done", desc: "Loop 1 to 5" }
        - { cmd: "if [ -f \"$1\" ]; then ...; else ...; fi", desc: "Is it a file?" }
        - { cmd: exit 1, desc: "End the script with failure" }
steps:
  - id: look
    title: Look at the starter
    instructions: |
      `greet.sh` exists but only prints `TODO`. Read it and run it.
    cmds: [cat greet.sh, ./greet.sh, ./greet.sh Ravi]

  - id: greet
    title: Finish greet.sh
    instructions: |
      Edit **`greet.sh`** so that:

      - `./greet.sh Ravi` prints exactly `Hello, Ravi!`
      - `./greet.sh` (no argument) prints exactly `Hello, world!`
    checks:
      - type: command.output_matches
        run: ~/scripts/greet.sh Ravi
        pattern: '^Hello, Ravi!$'
        title: "./greet.sh Ravi → Hello, Ravi!"
        fail: "`./greet.sh Ravi` should print `Hello, Ravi!`. Use `$1` for the first argument."
      - type: command.output_matches
        run: ~/scripts/greet.sh Ada
        pattern: '^Hello, Ada!$'
        title: Works with any name
        fail: "`./greet.sh Ada` should print `Hello, Ada!`. Don't hard-code the name."
      - type: command.output_matches
        run: ~/scripts/greet.sh
        pattern: '^Hello, world!$'
        title: "./greet.sh → Hello, world!"
        fail: "With no argument, it should print `Hello, world!`. Try `name=\"${1:-world}\"`."
    hints:
      - "`$1` holds the first argument."
      - "`${1:-world}` uses `$1`, or `world` when it's empty."
      - "Two lines: `name=\"${1:-world}\"` then `echo \"Hello, $name!\"`"
    solution: |
      cat > ~/scripts/greet.sh <<'EOF'
      #!/bin/bash
      name="${1:-world}"
      echo "Hello, $name!"
      EOF

  - id: count
    title: Write count.sh
    instructions: |
      Create **`count.sh`** from scratch: it should print the numbers **1 to 5**, one per line,
      **using a `for` loop**. Don't forget the shebang and `chmod +x`.
    checks:
      - type: file.mode
        path: ~/scripts/count.sh
        mode: "+x"
        title: count.sh exists and is executable
        fail: "~/scripts/count.sh is missing or not executable. Create it with nano, then `chmod +x count.sh`."
      - type: script.custom
        title: It prints 1 to 5
        script: |
          out=$(~/scripts/count.sh 2>&1)
          [ "$out" = "$(printf '1\n2\n3\n4\n5')" ] || { echo "got: $out"; exit 1; }
        fail: "count.sh should print 1, 2, 3, 4, 5, one per line and nothing else. Run it yourself and compare."
      - type: file.contains
        path: ~/scripts/count.sh
        pattern: '^[[:space:]]*for[[:space:]]'
        title: It uses a for loop
        fail: "count.sh should use a `for` loop, not five echo lines."
    hints:
      - "`seq 1 5` prints 1 to 5. `$(seq 1 5)` puts that list into your loop."
      - "`for i in $(seq 1 5); do echo \"$i\"; done`"
    solution: |
      cat > ~/scripts/count.sh <<'EOF'
      #!/bin/bash
      for i in $(seq 1 5); do
        echo "$i"
      done
      EOF
      chmod +x ~/scripts/count.sh

  - id: check-file
    title: Write check-file.sh
    instructions: |
      Create **`check-file.sh`** that takes a path as its first argument and:

      - if it's a **regular file**, prints `exists` and exits with code **0**
      - otherwise (missing **or a directory**), prints `missing` and exits with code **1**

      Test it: `./check-file.sh /etc/passwd; echo $?` and `./check-file.sh /etc; echo $?`
    checks:
      - type: command.exit_code
        run: ~/scripts/check-file.sh /etc/passwd
        code: 0
        title: A real file → exit 0
        fail: "`./check-file.sh /etc/passwd` should exit with 0. Use `exit 0` in the file branch."
      - type: command.output_matches
        run: ~/scripts/check-file.sh /etc/passwd
        pattern: '^exists$'
        title: A real file → prints exists
        fail: "`./check-file.sh /etc/passwd` should print `exists`."
      - type: command.exit_code
        run: ~/scripts/check-file.sh /does/not/exist
        code: 1
        title: A missing path → exit 1
        fail: "A missing path should exit with 1. Use `exit 1` in the else branch."
      - type: command.exit_code
        run: ~/scripts/check-file.sh /etc
        code: 1
        title: A directory → exit 1
        fail: "`/etc` is a directory, not a regular file, so it should exit 1. Are you using `-f` (file) rather than `-e` (exists)?"
    hints:
      - "`[ -f \"$1\" ]` is true only for regular files."
      - "Use `if … then … else … fi`, and `exit 0` / `exit 1` in each branch."
      - "Don't forget the shebang and `chmod +x check-file.sh`."
    solution: |
      cat > ~/scripts/check-file.sh <<'EOF'
      #!/bin/bash
      if [ -f "$1" ]; then
        echo "exists"
        exit 0
      else
        echo "missing"
        exit 1
      fi
      EOF
      chmod +x ~/scripts/check-file.sh
```

---

## 5. Quiz 8.3: Bash basics

```yaml
passScore: 70
maxAttempts: null
shuffleQuestions: true
showAnswers: true
questions:
  - type: code_output
    prompt: "What does this print?"
    code: |
      x=5
      echo "$x apples"
    codeLanguage: bash
    accepted: ["5 apples"]
    explanation: "`$x` is replaced by its value inside double quotes."

  - type: single
    prompt: "Why does `name = \"Ravi\"` fail with `name: command not found`?"
    options: ["`name` is a reserved word", "Spaces around `=` make Bash treat `name` as a command with arguments", "Variables must be uppercase", "Strings need single quotes"]
    correct: [1]
    explanation: "Assignments must have no spaces: `name=\"Ravi\"`. With spaces, Bash tries to run a program called `name`."

  - type: code_output
    prompt: "What does this print?"
    code: |
      test 3 -gt 5
      echo $?
    codeLanguage: bash
    accepted: ["1"]
    explanation: "`test` (the same as `[ ]`) exits 0 when true and 1 when false. 3 is not greater than 5, so the exit code is 1."

  - type: code_output
    prompt: "What does this print?"
    code: |
      for n in 1 2 3; do
        echo -n "$n"
      done
      echo
    codeLanguage: bash
    accepted: ["123"]
    explanation: "`echo -n` prints without a newline, so the three numbers end up on one line. The final `echo` ends the line."

  - type: single
    prompt: "In a script, what does `\"${1:-world}\"` give you?"
    options: ["Always the string `world`", "The first argument, or `world` if no first argument was given", "The first argument minus the word `world`", "An error if `$1` is empty"]
    correct: [1]
    explanation: "`${VAR:-default}` expands to `VAR`'s value, or to `default` when VAR is unset or empty."
```
