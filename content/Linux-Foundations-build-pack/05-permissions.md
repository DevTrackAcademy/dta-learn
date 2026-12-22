# Section 5: Permissions and users

> Items: **5.1** Article · **5.2** Lab `linux-permissions` · **5.3** Quiz
> Section description: Read and change who can read, write and run your files.

---

## 1. Video script: "Who can do what: Linux permissions" (≈7 min)

### Audience snapshot

| | |
| --- | --- |
| **They already know** | `ls -l` (they've seen the first column but ignored it), files and folders, redirection, `cat`, `nano`. Many have hit "Permission denied" before without understanding it. |
| **Cover most** | (1) Reading `-rwxr-x---`: the type character, then three triplets for **user, group, others**. (2) What r, w and x mean **for files** vs **for directories** (x = can enter). (3) Octal: r=4, w=2, x=1, so `755`, `644` and `600`. (4) `chmod +x`, `chmod 600`, `chmod u+x,go-w`. (5) `sudo` for one command as root, and `chown` to change owner. (6) Why `chmod 777` is a red flag. |
| **Ignore for now** | setuid, setgid and the sticky bit; ACLs (`setfacl`); umask (one-sentence mention at most); `/etc/shadow` details; PAM; creating users with `useradd` (a mention is fine). |
| **How to explain** | **An office building with keycards.** Each file has an owner (you), a team (group), and everyone else in the building (others). Each of those three gets a keycard with up to three permissions: read the document, write on it, and run it (or, for a room, walk in). Octal: **"read is 4, write is 2, run is 1; add them up per person."** Draw the 3×3 grid and fill it in live as you convert `rwxr-x---` → 750. |
| **Tone** | Practical, security-minded but not scary. |

### Script

| Time | On screen | Narration |
| --- | --- | --- |
| 0:00 | Title card, then `./deploy.sh` → `Permission denied` | "You've probably seen this. Today you'll learn exactly what it means, and how to fix it properly." |
| 0:20 | `ls -l deploy.sh`, zoom on `-rw-r--r--` | "That first column of `ls -l` is the file's permissions. Ten characters. Let's decode them." |
| 0:40 | Split into `-` / `rw-` / `r--` / `r--` | "The first character is the type: dash for a file, `d` for a directory. Then three groups of three: the **user** who owns it, the **group**, and **others**, meaning everyone else." |
| 1:15 | Office-keycard graphic | "Think of an office. The owner, their team, and everyone else in the building. Each gets a keycard." |
| 1:40 | r/w/x legend | "Each keycard can have up to three powers: **r**ead, **w**rite, and e**x**ecute, meaning run it as a program. A dash means 'no'." |
| 2:05 | Back to `-rw-r--r--` | "So this says: owner can read and write; group can read; others can read. Nobody can *run* it. That's why we got Permission denied." |
| 2:30 | `chmod +x deploy.sh`, `ls -l`, `./deploy.sh` | "`chmod` changes mode. `+x` adds execute. Now it runs." |
| 2:55 | Directory card: `drwxr-x---` | "For folders, the letters mean slightly different things. Read lets you *list* it. Write lets you create and delete files inside. And x lets you *enter* it, with `cd`, and reach files inside." |
| 3:25 | Number grid: r=4 w=2 x=1 | "You'll often see permissions as numbers. Read is 4, write is 2, execute is 1. Add them up for each person." |
| 3:50 | Fill the grid: rwx=7, r-x=5, ---=0 → 750 | "`rwx` is 4+2+1, seven. `r-x` is 4+1, five. Nothing is zero. So `rwxr-x---` is seven-five-zero." |
| 4:20 | Card: 755 / 644 / 600 | "Three numbers to know by heart: 755 for programs and folders, 644 for normal files, 600 for secrets, like keys and `.env` files: only you can read them." |
| 4:50 | `chmod 600 .env`, `ls -l .env` | "Setting an exact mode with a number replaces all nine bits at once." |
| 5:10 | Danger card: `chmod 777` | "And if you ever see advice to `chmod 777` something, be suspicious. That lets *anyone* on the machine change it, or replace a script with their own." |
| 5:35 | `ls -ld /opt`, `mkdir /opt/app` → denied; `sudo mkdir /opt/app` | "Some places belong to `root`, the administrator. `sudo` runs one command as root. Use it for that one command, not for everything." |
| 6:05 | `ls -ld /opt/app` (owned by root), `sudo chown user:user /opt/app` | "Things created with sudo belong to root. `chown` changes the owner. Owner, colon, group." |
| 6:35 | Outro | "In the lab you'll fix a script that won't run, lock down a secrets file, and set up a folder with sudo." |

**Recording notes:** keep the 3×3 grid graphic consistent with the `permission-bits` animation.

---

## 2. Article 5.1: Who can do what: permissions

- **title:** Who can do what: permissions
- **summary:** Read `rwx`, convert to octal, and use chmod, chown and sudo.
- **estimated_minutes:** 14 · **required:** true · **is_preview:** false

<!-- BLOCK type=markdown -->
````markdown
Linux is a multi-user system. Every file records **who owns it** and **who may read, change or run it**. "Permission denied" isn't the system being difficult; it's this protection working. Here's how to read it and how to change it safely.
````

<!-- BLOCK type=video provider=file url=https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/linux-foundations/videos/14bf6086-v5-who-can-do-what-linux-permissions.mp4 title="Who can do what: Linux permissions" -->

<!-- BLOCK type=markdown -->
````markdown
## Reading `ls -l`

```text
-rwxr-x---  1  user  dev  512  Dec 14 10:00  deploy.sh
│└┬┘└┬┘└┬┘     └┬─┘  └┬┘
│ │  │  │       │     └─ group
│ │  │  │       └─ owner (user)
│ │  │  └─ others: ---  (nothing)
│ │  └─ group:  r-x  (read, execute)
│ └─ user:   rwx  (read, write, execute)
└─ type: - file, d directory, l link
```

| Letter | On a **file** | On a **directory** |
| --- | --- | --- |
| `r` read | View the contents | **List** the names inside (`ls`) |
| `w` write | Change the contents | Create, rename and delete files inside |
| `x` execute | **Run** it as a program | **Enter** it (`cd`) and reach files inside |
| `-` | Not allowed | Not allowed |
````

<!-- BLOCK type=interactive slug=permission-bits width=wide aspect=16/9 title="Permission decoder" caption="Toggle the bits and watch the symbolic and octal forms update together. Then try the challenges." props={"start":"644","mode":"explore"} -->

<!-- BLOCK type=markdown -->
````markdown
## Octal: permissions as numbers

Each permission has a value: **r = 4, w = 2, x = 1**. Add them up for each of user, group and others:

| Symbolic | Math | Octal |
| --- | --- | --- |
| `rwx` | 4+2+1 | **7** |
| `rw-` | 4+2 | **6** |
| `r-x` | 4+1 | **5** |
| `r--` | 4 | **4** |
| `---` | 0 | **0** |

So `rwxr-xr-x` = **755**, `rw-r--r--` = **644**, `rw-------` = **600**.

| Mode | Typical use |
| --- | --- |
| `755` | Scripts, programs and folders others may use |
| `644` | Ordinary files |
| `700` | Private folders |
| `600` | Secrets: SSH keys, `.env`, passwords |

## Changing permissions: `chmod`

```bash
chmod +x deploy.sh        # add execute for everyone
chmod u+x deploy.sh       # add execute for the user (owner) only
chmod go-w notes.txt      # remove write from group and others
chmod 600 .env            # set exactly rw-------
chmod 755 tools/          # set exactly rwxr-xr-x
chmod -R 755 site/        # apply recursively to a folder and its contents
```

Symbolic form: **who** (`u` user, `g` group, `o` others, `a` all) + **operator** (`+` add, `-` remove, `=` set exactly) + **what** (`r`, `w`, `x`).
````

<!-- BLOCK type=callout tone=danger title="Never chmod 777" -->
````markdown
`777` lets **anyone** on the machine change the file, including replacing your script with their own. If something "only works with 777", the real fix is the right owner (`chown`) or the right group, not opening it to everyone.
````

<!-- BLOCK type=markdown -->
````markdown
## Users, root and sudo

| Command | What it does |
| --- | --- |
| `whoami` | Your user name |
| `id` | Your user id and the groups you belong to |
| `sudo <command>` | Run **one** command as `root`, the administrator |
| `sudo chown user:user file` | Change the owner and group of a file |
| `ls -ld /opt` | Show a **folder's own** permissions (`-d`) rather than its contents |

`root` can read and change anything, so system folders like `/etc`, `/usr` and `/opt` belong to root. When you need to change something there, prefix that **one** command with `sudo`.
````

<!-- BLOCK type=callout tone=warning title="sudo creates root-owned files" -->
````markdown
`sudo mkdir /opt/app` creates a folder owned by **root**. Your normal user then can't write into it. Follow it with `sudo chown user:user /opt/app` to hand it over.
````

<!-- BLOCK type=callout tone=tip -->
````markdown
`stat -c '%a %U %n' file` prints the octal mode, owner and name. That's handy for checking your work: `stat -c '%a' .env` should print `600`.
````

<!-- BLOCK type=markdown -->
````markdown
## In the next lab you'll…

Fix a deploy script that won't run, lock down a world-writable `.env` file, create a private folder, take write access away from everyone else with symbolic `chmod`, and see for yourself why root-owned folders like `/opt` need `sudo`.
````

---

## 3. Interactive animation spec: `permission-bits`

| Field | Value |
| --- | --- |
| **slug** | `permission-bits` |
| **title** | Permission decoder |
| **description** | A 3×3 grid of toggles (user/group/others × r/w/x) kept in sync with the symbolic string, the octal number, and a plain-English sentence. Challenge mode asks for target modes. |
| **default_aspect** | `16/9` |
| **packages** | `motion` |

### Learning goal

Instant two-way mapping between `rwxr-x---`, `750`, and "the owner can read, write and run; the group can read and run; others can do nothing".

### Layout

- **Top:** a big symbolic string `-rwxr-x---` with each character in its own cell, coloured by owner class (user, group, others). Clicking a character toggles it.
- **Middle:** a 3×3 grid of toggle switches. Rows are User, Group, Others; columns are Read (4), Write (2), Execute (1). Each row has a running sum: a small "4+2+1 = **7**" equation that animates digits as bits change.
- **Right:** the octal display `750`, editable (type 3 digits), plus the sentence, plus the `chmod 750 file` command to copy.
- **File/Directory switch:** changes the column labels to "list / create-delete / enter" and updates the sentence.
- **Bottom:** challenge card and **Reset** button.

### Props

```json
{
  "start": "644",
  "mode": "explore",
  "kind": "file",
  "challenges": [
    { "prompt": "A script everyone can run but only you can edit.", "answer": "755" },
    { "prompt": "An SSH private key: only you can read and write it.", "answer": "600" },
    { "prompt": "A private folder only you can enter.", "answer": "700" },
    { "prompt": "A normal document others can read.", "answer": "644" },
    { "prompt": "Decode -rwxr-x---", "answer": "750", "input": "octal" }
  ]
}
```

### Behaviour

- Every change animates all four representations at once: the toggle slides, the letter flips between `-` and the letter, the row sum ticks, and the octal digit rolls like an odometer (motion `animate` on translateY).
- Typing an invalid octal digit (8 or 9) shakes the input and shows "Each digit is 0–7: r(4)+w(2)+x(1)".
- **Danger detector:** if others has `w`, show a red banner "Anyone can modify this", and if the mode is `777`, show "Never 777".
- In challenge mode, **Check** compares the octal value. Correct → `celebrate()` and the next challenge.

### Session outcomes

| Outcome | When | correct |
| --- | --- | --- |
| `correct` | The challenge answer matches | true; `complete()` after the last challenge |
| `too-open` | The mode grants more than the answer (a superset of bits) | false |
| `too-closed` | The mode grants less (a subset) | false |
| `world-writable` | Others has `w` | false |
| `wrong` | Anything else | false |

### Acceptance

- Typing `750` sets the toggles and the string to `-rwxr-x---`.
- In Directory mode the sentence for `711` reads: "Owner can list, change and enter; group and others can enter but not list."
- Fully keyboard operable: each switch is a `role="switch"` with an `aria-label` like "Group execute".

---

## 4. Lab 5.2: `linux-permissions`

<!-- FILE labs/linux-permissions/lab.yaml -->
```yaml
apiVersion: labs/v1
kind: Lab
metadata:
  slug: linux-permissions
  title: Fix the permissions
  description: Read ls -l output, make a script runnable, lock down a secrets file, create a private folder, and use sudo and chown.
  tags: [linux, permissions, security]
  difficulty: beginner
  estimatedMinutes: 20
runtime:
  type: terminal
  image: linux-git
  limits: { idleTimeoutMinutes: 30 }
init:
  - run: |
      rm -rf ~/app
      sudo rm -rf /opt/app
      mkdir -p ~/app
      printf '#!/bin/bash\necho "deploy ok"\n' > ~/app/deploy.sh
      chmod 644 ~/app/deploy.sh
      echo "API_KEY=abc123" > ~/app/.env
      chmod 666 ~/app/.env
ui:
  cwd: /home/user/app
  cheatsheet:
    - title: Inspect
      items:
        - { cmd: ls -la, desc: "Modes, owners and hidden files" }
        - { cmd: ls -ld dir, desc: "A folder's own permissions" }
        - { cmd: "stat -c '%a %U %n' file", desc: "Octal mode, owner, name" }
    - title: Change
      items:
        - { cmd: chmod +x file, desc: "Make executable" }
        - { cmd: chmod 600 file, desc: "Only the owner can read/write" }
        - { cmd: chmod 700 dir, desc: "Private folder" }
    - title: Admin
      items:
        - { cmd: sudo cmd, desc: "Run one command as root" }
        - { cmd: sudo chown user:user path, desc: "Change owner and group" }
steps:
  - id: look
    title: Read the permission strings
    instructions: |
      List the folder in long form and read the first column of each file.

      - Who can **run** `deploy.sh`?
      - Who can **write** to `.env`? Is that a problem?
    cmds: [ls -la, "stat -c '%a %U %n' deploy.sh .env", ./deploy.sh, whoami, id]

  - id: make-exec
    title: Make deploy.sh runnable
    instructions: |
      Running `./deploy.sh` fails with *Permission denied*. Fix it so the script runs and prints
      `deploy ok`.
    checks:
      - type: file.mode
        path: ~/app/deploy.sh
        mode: "+x"
        title: deploy.sh is executable
        fail: "deploy.sh still has no x bit. Run `ls -l deploy.sh` and look at the first column."
      - type: command.output_matches
        run: ~/app/deploy.sh
        pattern: "deploy ok"
        title: The script runs
        fail: "The script didn't print 'deploy ok'. Try running `./deploy.sh` yourself."
    hints:
      - "There's a chmod shortcut that **adds** execute permission."
      - "`chmod +x deploy.sh`"
    solution: chmod +x ~/app/deploy.sh

  - id: lock-env
    title: Lock down the secrets file
    instructions: |
      Right now **everyone** can read and write `.env` (mode `666`). Make it readable and writable
      **only by you**, and inaccessible to everyone else.
    checks:
      - type: file.mode
        path: ~/app/.env
        mode: "600"
        title: .env is 600
        fail: ".env isn't 600 yet. `ls -l .env` should show -rw-------."
    hints:
      - "Owner gets read + write = 4 + 2. Group and others get 0."
      - "`chmod 600 .env`"
    solution: chmod 600 ~/app/.env

  - id: private-dir
    title: Create a private folder
    instructions: |
      Create a folder **`~/app/private`** that only you can list, write to and enter.
      Nobody else should be able to do anything with it.
    checks:
      - type: dir.exists
        path: ~/app/private
        title: private/ exists
        fail: "There's no ~/app/private folder yet. Create it with `mkdir`."
      - type: script.custom
        title: private/ is 700
        script: |
          m=$(stat -c '%a' ~/app/private 2>/dev/null)
          [ "$m" = "700" ] || { echo "mode is $m"; exit 1; }
        fail: "private/ should be mode 700 (rwx------). Check with `ls -ld private`."
    hints:
      - "For a folder, you need r, w **and** x to use it fully."
      - "rwx for you is 7. Nothing for anyone else is 0."
      - "`mkdir private && chmod 700 private`"
    solution: mkdir -p ~/app/private && chmod 700 ~/app/private

  - id: sudo-chown
    title: Set up /opt/app with sudo
    instructions: |
      Apps are often installed in `/opt`, which belongs to `root`. Try `mkdir /opt/app` and
      notice it fails.

      Use **sudo** to create **`/opt/app`**, then use **chown** so that **you** (`user`, group
      `user`) own it. Finally, prove it by creating `/opt/app/hello.txt` **without** sudo.
    checks:
      - type: script.custom
        title: /opt/app is owned by user
        script: |
          [ -d /opt/app ] || { echo "/opt/app does not exist"; exit 1; }
          o=$(stat -c '%U:%G' /opt/app)
          [ "$o" = "user:user" ] || { echo "owner is $o"; exit 1; }
        fail: "/opt/app is missing or still owned by root. Use `sudo mkdir /opt/app`, then `sudo chown user:user /opt/app`."
      - type: script.custom
        title: hello.txt was created by you
        script: |
          [ -f /opt/app/hello.txt ] && [ "$(stat -c '%U' /opt/app/hello.txt)" = "user" ]
        fail: "/opt/app/hello.txt is missing or owned by root. Create it without sudo: `touch /opt/app/hello.txt`."
    hints:
      - "`sudo` runs one command as root. What owns a folder made with sudo?"
      - "`sudo chown user:user /opt/app` hands it to you."
      - "`sudo mkdir /opt/app && sudo chown user:user /opt/app && touch /opt/app/hello.txt`"
    solution: sudo mkdir -p /opt/app && sudo chown user:user /opt/app && touch /opt/app/hello.txt
```

> **Lab CI note:** the `sudo-chown` step assumes the runner has passwordless `sudo` and a `user` account, as the `linux-git` image does. If `npm run labs:ci` runs on a machine without them, test this step by hand in the app.

---

## 5. Quiz 5.3: Permissions

```yaml
passScore: 70
maxAttempts: null
shuffleQuestions: true
showAnswers: true
questions:
  - type: single
    prompt: "What is `-rwxr-x---` in octal?"
    options: ["`755`", "`750`", "`740`", "`770`"]
    correct: [1]
    explanation: "User `rwx` = 4+2+1 = 7, group `r-x` = 4+1 = 5, others `---` = 0. So 750."

  - type: text
    prompt: "Which three-digit mode gives the owner read and write, and gives everyone else **nothing**?"
    accepted: ["600"]
    explanation: "Owner rw = 4+2 = 6; group and others = 0. This is the standard mode for secrets like SSH keys and `.env` files."

  - type: single
    prompt: "Why is `chmod 777 script.sh` a bad idea?"
    options: ["It makes the script run slower", "Anyone on the machine can modify it, for example replacing it with malicious code", "It hides the file from `ls`", "It makes the file owned by root"]
    correct: [1]
    explanation: "The final 7 gives **others** write permission. Anyone could change what your script does."

  - type: single
    prompt: "On a **directory**, what does the `x` permission allow?"
    options: ["Running the directory as a program", "Entering it with `cd` and reaching the files inside", "Deleting the directory", "Listing the names inside"]
    correct: [1]
    explanation: "For directories, `x` means *search/enter*. Listing names needs `r`; creating or deleting entries needs `w`."

  - type: code_output
    prompt: "What does this print?"
    code: |
      touch f
      chmod 640 f
      stat -c '%A' f
    codeLanguage: bash
    accepted: ["-rw-r-----"]
    explanation: "6 = rw-, 4 = r--, 0 = ---. `%A` prints the symbolic form with the type character first."
```
