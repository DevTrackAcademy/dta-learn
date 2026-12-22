# Section 9: Capstone: on-call shift

> Items: **9.1** Article · **9.2** Lab `oncall-disk-hog` (seeded, server-verified) · **9.3** Lab `bash-log-summary` (compile, hidden tests, server-verified)
> Section description: Put it all together on a simulated on-call shift.

There's no quiz and no new animation here. The capstone reuses skills from Sections 1–8. Both labs are **server-verified**, which strengthens the certificate.

---

## 1. Video script: "Your on-call shift" (≈3 min, a briefing, not a lesson)

### Audience snapshot

| | |
| --- | --- |
| **They already know** | Everything in Sections 1–8. |
| **Cover most** | The **story** and the **two tasks**, what "done" looks like, and that answers are personal (seeded) and graded on the server. Remind them which earlier sections help: `du`/`find` (7), `sort -rn`/`head` (4), awk and scripts (4, 8). |
| **Ignore** | Don't teach new commands. Don't show solutions. |
| **How to explain** | A short in-character briefing: "It's 2 a.m., the disk alert fired, and the team wants a log report script." Keep it energetic and short. |

### Script

| Time | On screen | Narration |
| --- | --- | --- |
| 0:00 | Alert graphic "DISK 97% FULL" | "It's your first on-call shift. At 2 a.m., an alert fires: the disk is almost full." |
| 0:15 | Task card 1 | "Task one: find the single biggest file under `~/disk`. Every learner's machine is generated differently, so your answer is yours alone, and it's checked on our server." |
| 0:45 | Skill chips: `find -size`, `du -ah`, `sort -h`/`-n`, `head` | "You already have the tools: `find`, `du`, `sort`, `head`. Think about which one tells you sizes, then sort and take the top." |
| 1:15 | Task card 2 | "Task two: the team wants a reusable script that reads an access log and prints three numbers: total requests, server errors, and the busiest IP." |
| 1:45 | Format card (exact output) | "The output format must match exactly. Your script is run against hidden logs you can't see, including edge cases, so test it with your own inputs." |
| 2:15 | Skill chips: `awk`, `wc -l`, `sort \| uniq -c` | "`awk` is your friend here, and so is everything from the text-processing section." |
| 2:40 | Outro | "Finish both and you've earned your certificate. Good luck, on-call engineer." |

---

## 2. Article 9.1: Your on-call shift

- **title:** Your on-call shift
- **summary:** The brief for the two capstone tasks.
- **estimated_minutes:** 6 · **required:** true · **is_preview:** false

<!-- BLOCK type=markdown -->
````markdown
Congratulations on making it to the capstone! It's your first on-call shift, and two things need doing. There's no new material here, just you, a terminal, and everything you've learned.
````

<!-- BLOCK type=video provider=youtube url=TODO title="Your on-call shift" -->

<!-- BLOCK type=markdown -->
````markdown
## Task 1: Find the disk hog

A disk alert has fired. Somewhere under `~/disk` is one file eating far more space than the rest. **Find its path.**

- Your files are **generated just for you**. Nobody else has the same answer.
- Submit the path **relative to `~/disk`**, for example `backups/dump.sql`.
- The server checks your answer.

**Skills you'll need:** `find`, `du`, `sort`, `head` (Sections 4 and 7).

## Task 2: Log summary script

The team wants a script that turns an access log into a three-line summary. Each log line looks like:

```text
10.0.0.1 GET /login 200
```

That's **IP, method, path, status code**, separated by spaces. Your script reads the log on **standard input** and prints **exactly**:

```text
total: <number of non-empty lines>
errors: <number of lines whose status is 500–599>
top_ip: <the IP with the most requests>
```

Rules:

- If two IPs tie for the most requests, print the **alphabetically smallest** one.
- If the log is empty, print `top_ip: none`.
- Ignore blank lines.

Your script is run on our servers against **hidden** logs, including edge cases. Click **Run** with your own test input to try it before you click **Check**.

**Skills you'll need:** `awk` or `cut`, `sort | uniq -c`, `wc -l`, variables and `echo` (Sections 4 and 8).
````

<!-- BLOCK type=callout tone=tip title="Test like an engineer" -->
````markdown
Before checking, try these inputs yourself: an empty log, a log with a blank line in the middle, a tie between two IPs, and status codes `499`, `500`, `599` and `600`. Edge cases are exactly what hidden tests look for.
````

<!-- BLOCK type=markdown -->
````markdown
## Quick reference

Everything from Sections 1–8 on one page. Keep it open while you work.

| Job | Commands |
| --- | --- |
| Where am I, what's here? | `pwd`, `ls -la`, `cd PATH`, `cd ..`, `cd ~`, `cat FILE`, `less FILE` |
| Make, copy, move, delete | `mkdir -p`, `touch`, `cp`, `cp -r`, `mv`, `rm`, `rm -r`, `nano FILE` |
| Redirect and pipe | `>` overwrite, `>>` append, `2>` errors, `2>/dev/null` hide errors, `&>` both, `a \| b` |
| Slice text | `grep [-i -v -c -n]`, `cut -d, -fN`, `awk '{ print $1 }'`, `tail -n +2`, `head -N` |
| Count and rank | `wc -l`, `sort [-n -r -u -h]`, `uniq -c`, `sort \| uniq -c \| sort -rn \| head` |
| Permissions | `ls -l`, `chmod +x`, `chmod 600`, `chmod go-w`, `stat -c '%a %U' FILE`, `sudo`, `chown` |
| Processes | `ps aux`, `pgrep -f NAME`, `cmd &`, `jobs`, `fg`, `bg`, `kill PID`, `kill -9 PID` |
| Environment | `echo $HOME`, `export NAME=value`, `$PATH`, `which CMD`, `~/.bashrc` |
| Find and pack | `find DIR -name "*.log" -type f -size +1M`, `du -sh *`, `df -h`, `tar -czf / -tzf / -xzf` |
| Scripts | `#!/bin/bash`, `"$1"`, `${1:-default}`, `if [ -f "$f" ]; then … fi`, `for x in …; do … done`, `exit 1`, `$?` |
````

<!-- BLOCK type=callout tone=info title="Your certificate" -->
````markdown
When both capstone labs and every other required item are complete, your certificate is issued automatically. It includes a public verification page you can link from your CV or LinkedIn.
````

---

## 3. Lab 9.2: `oncall-disk-hog` (seeded challenge)

### 3.1 New generator: `disk-hog`

Add this to `src/lib/labs/challenges.ts` and register it in `generators` under the key `disk-hog`, then redeploy. **Match the exact types and field shapes of the existing `failed-logins` and `top-ip` generators.** The field names below follow the guide (`{ prompt, files, answer, answerHint }`). If the existing generators represent files differently (for example `{ path, content, mode }`), adapt the `files.push` line.

```ts
// disk-hog: one clearly largest file hidden among ~14 files of distinct sizes.
// Pure function of the seeded rand() so the server can recompute the answer.
export function diskHog(rand: () => number) {
  const dirs = [
    "projects/site", "projects/api", "downloads", "backups",
    "cache/thumbs", "music/live", "videos/raw",
  ];
  const names = [
    "data.bin", "dump.sql", "archive.tar", "frames.raw", "notes.log",
    "build.cache", "track.wav", "export.json", "old.iso", "session.dat",
  ];
  const pick = <T,>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];

  const count = 14;
  // Distinct sizes (multiples of 6151 bytes ≈ 6–86 KB) guarantee exactly one largest file.
  const sizes = Array.from({ length: count }, (_, i) => (i + 1) * 6151);
  for (let i = sizes.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [sizes[i], sizes[j]] = [sizes[j], sizes[i]];
  }

  const used = new Set<string>();
  const files: { path: string; content: string }[] = [];
  let biggest = { rel: "", size: -1 };

  for (let i = 0; i < count; i++) {
    let rel: string;
    do { rel = `${pick(dirs)}/${pick(names)}`; } while (used.has(rel));
    used.add(rel);
    const size = sizes[i];
    files.push({ path: `~/disk/${rel}`, content: "x".repeat(size - 1) + "\n" });
    if (size > biggest.size) biggest = { rel, size };
  }

  return {
    prompt:
      "A disk alert fired. Which single file under `~/disk` is the largest? " +
      "Answer with its path relative to `~/disk` (for example `backups/dump.sql`).",
    files,
    answer: biggest.rel,
    answerHint: "Path relative to ~/disk, e.g. backups/dump.sql",
  };
}
```

> If the answer check is an exact string comparison, consider normalising submissions server-side: trim whitespace, and strip a leading `~/disk/`, `/home/user/disk/` or `./`. That way learners who paste a full path aren't marked wrong for the format.

### 3.2 lab.yaml

<!-- FILE labs/oncall-disk-hog/lab.yaml -->
```yaml
apiVersion: labs/v1
kind: Lab
metadata:
  slug: oncall-disk-hog
  title: "Capstone: Find the disk hog"
  description: A disk alert fired. Find the single largest file in your personally generated file tree. Your answer is verified on the server.
  tags: [linux, capstone, find, du]
  difficulty: intermediate
  estimatedMinutes: 20
runtime:
  type: terminal
  image: linux-git
  limits: { idleTimeoutMinutes: 45 }
init:
  - run: |
      mkdir -p ~/disk
ui:
  cwd: /home/user/disk
  cheatsheet:
    - title: Sizes
      items:
        - { cmd: du -ah DIR, desc: "Size of every file and folder" }
        - { cmd: ls -lS DIR, desc: "List one folder, biggest first" }
        - { cmd: "find DIR -type f -size +50k", desc: "Files over 50 KiB" }
    - title: Sort and trim
      items:
        - { cmd: sort -h, desc: "Sort human sizes (4K, 2M)" }
        - { cmd: sort -n, desc: "Sort plain numbers" }
        - { cmd: sort -r, desc: "Reverse" }
        - { cmd: head -1, desc: "Top line" }
steps:
  - id: survey
    title: Survey the disk
    instructions: |
      Your personal file tree is in `~/disk`. Get a feel for it: how many folders, how many
      files, and roughly how big?
    cmds: [tree ~/disk, du -sh ~/disk, du -sh ~/disk/*]

  - id: hog
    title: Name the disk hog
    instructions: |
      Find the **single largest file** under `~/disk` and submit its path **relative to
      `~/disk`** (for example `backups/dump.sql`).

      Folders don't count, only files.
    checks:
      - type: challenge.answer
        generator: disk-hog
        title: Largest file identified
        fail: "That's not the largest file. Make sure you're comparing files, not folders, and sorting by size, biggest first."
    hints:
      - "`du -a` lists every file and folder with its size. `find -type f` lists only files."
      - "Sorting needs to be numeric (or `-h` for human sizes), biggest first."
      - "`find ~/disk -type f -printf '%s %P\\n' | sort -rn | head -1`  (or `du -a ~/disk | sort -rn` and ignore folders)"
```

> Lab CI can't run the `challenge.answer` step locally (the answer is computed on the server). Test it in the app with two different accounts and confirm they get different trees and answers.

---

## 4. Lab 9.3: `bash-log-summary` (compile, hidden tests)

### 4.1 Enable Bash as a compile language

Judge0 CE ships a Bash language (commonly id **46**, "Bash (5.0.0)". **Confirm the id** with **Studio → Settings → Fetch languages from Judge0**). Add a row to `compile_languages`:

| slug | name | judge0 id | main file |
| --- | --- | --- | --- |
| `bash` | Bash | `46` (verify) | `main.sh` |

**Fallback, if you'd rather not add a language:** use `language: multi` with `runtime.multiFile: { compile: "true", run: "bash main.sh" }`. Everything else stays the same.

### 4.2 lab.yaml

<!-- FILE labs/bash-log-summary/lab.yaml -->
```yaml
apiVersion: labs/v1
kind: Lab
metadata:
  slug: bash-log-summary
  title: "Capstone: Log summary script"
  description: Write a Bash script that summarises an access log from stdin. Graded on the server against hidden logs.
  tags: [bash, awk, capstone, text-processing]
  difficulty: intermediate
  estimatedMinutes: 30
runtime:
  type: compile
  language: bash
  # Fallback if no `bash` language row exists:
  # language: multi
  # multiFile: { compile: "true", run: "bash main.sh" }
  limits: { cpuSeconds: 2, wallSeconds: 5, memoryMiB: 128 }
files:
  - path: main.sh
    main: true
    content: |
      #!/bin/bash
      # Read an access log from standard input. Each line: IP METHOD PATH STATUS
      #   e.g.  10.0.0.1 GET /login 200
      #
      # Print EXACTLY three lines:
      #   total: <number of non-empty lines>
      #   errors: <number of lines whose status is 500-599>
      #   top_ip: <IP with the most requests; ties -> alphabetically smallest; "none" if no lines>
      #
      # Tip: awk splits each line into $1 $2 $3 $4. `awk '{ print $1 }'` prints the IP.

      echo "total: 0"
      echo "errors: 0"
      echo "top_ip: none"
  - path: sample.log
    editable: false
    content: |
      10.0.0.1 GET / 200
      10.0.0.2 GET /login 500
      10.0.0.1 POST /login 302
      10.0.0.3 GET /api 503
      10.0.0.1 GET /api 200
ui:
  layout: editor-output
steps:
  - id: run-it
    title: Run the starter
    instructions: |
      Paste the contents of `sample.log` into the **stdin** box and click **Run**.
      The starter prints placeholder numbers. Your job is to make them real.
      Expected output for the sample:

      ```text
      total: 5
      errors: 2
      top_ip: 10.0.0.1
      ```

  - id: summary
    title: Summarise the log
    instructions: |
      Make `main.sh` print the correct summary for **any** log on stdin.

      - **total**: non-empty lines
      - **errors**: status `500`–`599` inclusive (`499` and `600` are *not* errors)
      - **top_ip**: the IP with the most requests. On a tie, the alphabetically smallest
        (as plain text). For an empty log, `none`.

      Hidden tests include an empty log, blank lines, ties and boundary status codes.
    checks:
      - type: program.io
        title: Log summaries
        compare: { trim: lines, ordered: true, caseSensitive: true }
        cases:
          - name: sample
            stdin: |
              10.0.0.1 GET / 200
              10.0.0.2 GET /login 500
              10.0.0.1 POST /login 302
              10.0.0.3 GET /api 503
              10.0.0.1 GET /api 200
            stdout: |
              total: 5
              errors: 2
              top_ip: 10.0.0.1
          - name: tie-breaks-alphabetically
            hidden: true
            stdin: |
              10.0.0.9 GET / 200
              10.0.0.4 GET / 200
            stdout: |
              total: 2
              errors: 0
              top_ip: 10.0.0.4
          - name: empty-log
            hidden: true
            stdin: ""
            stdout: |
              total: 0
              errors: 0
              top_ip: none
          - name: blank-lines
            hidden: true
            stdin: |
              10.0.0.7 GET / 200

              10.0.0.7 GET / 404
            stdout: |
              total: 2
              errors: 0
              top_ip: 10.0.0.7
          - name: status-boundaries
            hidden: true
            stdin: |
              8.8.8.8 GET / 499
              8.8.4.4 GET / 500
              8.8.4.4 GET / 600
            stdout: |
              total: 3
              errors: 1
              top_ip: 8.8.4.4
          - name: tie-with-errors
            hidden: true
            stdin: |
              10.1.1.1 GET / 200
              10.1.1.2 GET / 500
              10.1.1.2 GET / 502
              10.1.1.3 GET / 200
              10.1.1.2 GET / 200
              10.1.1.1 GET / 503
              10.1.1.1 GET / 201
            stdout: |
              total: 7
              errors: 3
              top_ip: 10.1.1.1
          - name: mixed-ips
            hidden: true
            stdin: |
              192.168.1.5 GET /a 404
              192.168.1.5 GET /b 599
              172.16.0.2 GET /c 500
            stdout: |
              total: 3
              errors: 2
              top_ip: 192.168.1.5
    hints:
      - "Do it all in one `awk` program: count lines, count errors, and count each IP in an array like `c[$1]++`."
      - "Skip blank lines with the pattern `NF { ... }` (NF is the number of fields; 0 on a blank line)."
      - "In the `END { }` block, loop `for (ip in c)` and keep the best: a higher count, or an equal count with `ip < best`."
solution:
  main.sh: |
    #!/bin/bash
    awk '
    NF {
      total++
      if ($4 >= 500 && $4 <= 599) errors++
      c[$1]++
    }
    END {
      best = ""; bc = 0
      for (ip in c) {
        if (c[ip] > bc || (c[ip] == bc && ip < best)) { best = ip; bc = c[ip] }
      }
      if (best == "") best = "none"
      printf "total: %d\nerrors: %d\ntop_ip: %s\n", total, errors, best
    }'
```

> **Why this design resists hard-coding:** the only visible case is the sample. The six hidden cases cover the empty log, blank lines, both tie-break directions, and the 499/500/599/600 boundaries. Lab CI (with `JUDGE0_URL` set) confirms the starter fails and the solution passes every case.
