# Section 7: Find, archive, install

> Items: **7.1** Article · **7.2** Lab `linux-find-archive` · **7.3** Quiz
> Section description: Find files by name and size, pack them into archives, and learn how software gets installed.

---

## 1. Video script: "Find it, pack it, install it" (≈6 min)

### Audience snapshot

| | |
| --- | --- |
| **They already know** | Navigation, globs (`*.txt`), pipes, `sort`, `head`, `wc -l`, permissions, sudo. They've downloaded and unzipped `.zip` files in a GUI, and used an app store. |
| **Cover most** | (1) `find PATH -name "*.log"` (and **why the quotes**). (2) `-type f`/`-type d`, `-size +1M`, `-mtime -7`. (3) `du -sh *` and `df -h` to find what's using space. (4) `tar -czf`, `tar -tzf`, `tar -xzf -C`: create, list, extract. (5) `zip`/`unzip` exist for Windows-friendly sharing. (6) **Concept only:** package managers: `apt update`, `apt install`, `apt list --installed`, and that apt fetches `.deb` packages from repositories and resolves dependencies. |
| **Ignore for now** | `find -exec` and `xargs` (one mention: "next level"), `locate`, compression algorithm comparisons (xz, zstd), building from source, snaps and flatpaks, PPAs, `apt` pinning. |
| **How to explain** | **find = a search party with a checklist.** Each test (`-name`, `-size`, `-type`) is one item on the checklist, and a file must pass all of them. **tar = a moving box:** `c` packs it, `t` reads the label/inventory, `x` unpacks. `z` is vacuum-sealing it (gzip). `f` is the label naming the box, and it must be followed by the filename. **apt = an app store for the terminal.** Because the sandbox has no internet, **show apt in a recording from a real machine** and say clearly that the lab won't download anything. |
| **Tone** | Utility-belt. "These are the tools you'll reach for every week." |

### Script

| Time | On screen | Narration |
| --- | --- | --- |
| 0:00 | Title card | "Three everyday jobs: finding files, packing them up, and installing software." |
| 0:15 | `find ~/data -name "*.csv"` | "`find` searches a folder and everything under it. Here: every file whose name ends in `.csv`." |
| 0:40 | Card: why the quotes | "Quote the pattern. Without quotes, the *shell* expands `*.csv` first, using files in your current folder, and `find` gets the wrong question." |
| 1:05 | `find ~/data -type f -size +1M` | "Stack tests like a checklist: `-type f` for files only, `-size +1M` for bigger than one megabyte. A file must pass every test." |
| 1:35 | `find ~/data -mtime -7` | "`-mtime -7` means modified in the last seven days. Great for 'what changed recently?'" |
| 1:55 | `du -sh ~/data/*`, `df -h` | "Disk full? `du -sh` shows how big each folder is, in human-friendly units. `df -h` shows how full each disk is." |
| 2:25 | Moving-box graphic: c / t / x | "Now archives. `tar` bundles many files into one. Think of a moving box: `c` creates, `t` lists the contents, and `x` extracts." |
| 2:50 | `tar -czf backup.tar.gz -C ~/data reports` | "`z` compresses with gzip. `f` names the archive, so it always goes last, right before the filename. `-C ~/data` means 'pack from inside this folder', so the archive holds `reports/…`, not the full path." |
| 3:30 | `tar -tzf backup.tar.gz` | "Always peek before unpacking: `t` lists what's inside." |
| 3:50 | `mkdir restore; tar -xzf backup.tar.gz -C restore; tree restore` | "Extract with `x`, and use `-C` to choose where." |
| 4:15 | `zip -r reports.zip reports`, `unzip -l reports.zip` | "Sending to a Windows user? `zip` and `unzip` work the same way, with formats everyone can open." |
| 4:35 | **Real machine recording:** `sudo apt update`, `sudo apt install cowsay`, `cowsay hi` | "Finally, installing software. Debian and Ubuntu use `apt`. `apt update` refreshes the catalogue, and `apt install` downloads the package and everything it depends on." |
| 5:15 | Sandbox: `apt list --installed \| head`, `dpkg -l \| grep git` | "Our lab sandbox has no internet, so you won't install anything there, but you can still see what's installed. `apt` and `dpkg` keep a record of every package." |
| 5:40 | Outro | "In the lab you'll hunt down big files, back up reports into an archive, and restore them." |

**Recording notes:** the apt segment must come from a real Debian/Ubuntu machine. Add a lower-third: "Not available in the lab sandbox (no internet)".

---

## 2. Article 7.1: Finding, packing and installing

- **title:** Finding, packing and installing
- **summary:** `find`, `du`, `tar`, and how apt works.
- **estimated_minutes:** 12 · **required:** true · **is_preview:** false

<!-- BLOCK type=markdown -->
````markdown
Three jobs you'll do every week on a Linux machine: **find** files you've lost track of, **pack** them into an archive to back up or share, and **install** software.
````

<!-- BLOCK type=video provider=file url=https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/linux-foundations/videos/4b4403c1-v7-find-pack-install.mp4 title="Find it, pack it, install it" -->

<!-- BLOCK type=markdown -->
````markdown
## find: search by name, type, size and age

```bash
find PATH TESTS...
```

`find` walks through `PATH` and **every folder inside it**, printing each item that passes **all** the tests.

| Test | Matches |
| --- | --- |
| `-name "*.log"` | Names ending in `.log` (case-sensitive) |
| `-iname "*.jpg"` | Same, ignoring case |
| `-type f` / `-type d` | Files only / directories only |
| `-size +1M` | Bigger than 1 MiB (`-size -10k`: smaller than 10 KiB) |
| `-mtime -7` | Modified within the last 7 days |
| `-empty` | Empty files or folders |

```bash
find ~/data -name "*.csv"
find ~/data -type f -size +1M
find /var/log -name "*.log" -mtime -1
find . -type d -empty
```
````

<!-- BLOCK type=callout tone=warning title="Quote the pattern" -->
````markdown
Write `find . -name "*.csv"`, **with quotes**. Without them the shell expands `*.csv` *before* `find` runs, using files in your **current** folder, and find receives the wrong pattern (or an error).
````

<!-- BLOCK type=interactive slug=find-filter width=wide aspect=16/9 title="find, test by test" caption="Add tests and watch files drop out of the results. Each file must pass every test." props={"challenge":"big-files"} -->

<!-- BLOCK type=markdown -->
````markdown
## What's using my disk?

| Command | Shows |
| --- | --- |
| `du -sh ~/data` | Total size of a folder |
| `du -sh ~/data/*` | Size of each item inside |
| `du -sh * \| sort -h` | ...sorted smallest to largest |
| `df -h` | How full each disk is |

## tar: archives

`tar` bundles files and folders into **one** archive file. Add `z` to compress it with gzip (`.tar.gz`).

| Flags | Meaning |
| --- | --- |
| `c` | **C**reate an archive |
| `t` | Lis**t** what's inside |
| `x` | E**x**tract |
| `z` | gzip compression |
| `v` | Verbose (print each file) |
| `f FILE` | The archive's **f**ilename. Always last, directly before the name |
| `-C DIR` | Change into `DIR` first |

```bash
tar -czf backup.tar.gz -C ~/data reports     # pack ~/data/reports as reports/...
tar -tzf backup.tar.gz                       # peek inside
mkdir -p ~/restore
tar -xzf backup.tar.gz -C ~/restore          # unpack into ~/restore
```
````

<!-- BLOCK type=callout tone=tip -->
````markdown
**Always run `tar -tzf` before extracting** an archive someone gave you. It shows the paths inside, so you know exactly where files will land and that nothing will overwrite your own.
````

<!-- BLOCK type=markdown -->
````markdown
`zip -r site.zip site/` and `unzip site.zip` do the same job in a format Windows and macOS open natively.

## Installing software: apt

Debian and Ubuntu install software from online **repositories** using **apt**. It downloads `.deb` packages and automatically installs anything they depend on.

| Command | What it does |
| --- | --- |
| `sudo apt update` | Refresh the list of available packages |
| `sudo apt install tree` | Install a package (and its dependencies) |
| `sudo apt remove tree` | Uninstall it |
| `sudo apt upgrade` | Upgrade everything installed |
| `apt search json` | Search the catalogue |
| `apt list --installed` | What's installed |
| `dpkg -l` | The low-level list of installed packages |

`dpkg` is the low-level tool that installs a single `.deb` file. `apt` sits on top: it finds packages, downloads them and handles dependencies.
````

<!-- BLOCK type=callout tone=info title="No internet in the lab" -->
````markdown
Our browser sandbox has no network access, so `apt install` can't download anything there. Everything you need is already installed. You can still explore what's on the system with `apt list --installed` and `dpkg -l`.
````

<!-- BLOCK type=markdown -->
````markdown
## In the next lab you'll…

Find every CSV and every big file in a data folder, back up the `reports` folder into a `.tar.gz`, peek inside it, and restore it somewhere else.
````

---

## 3. Interactive animation spec: `find-filter`

| Field | Value |
| --- | --- |
| **slug** | `find-filter` |
| **title** | find, test by test |
| **description** | A visual folder tree of files with sizes and ages. Learners add `find` tests as chips; files that fail a test drop out with an animation, showing that tests combine with AND. |
| **default_aspect** | `16/9` |
| **packages** | `motion` |

### Learning goal

`find` walks the whole tree recursively, every test must pass, and `-size`/`-mtime` use `+` for "more than" and `-` for "less than".

### Layout

- **Top:** the command line being built, like `find ~/data -type f -size +1M`, made of removable chips. An **Add test** dropdown offers `-name`, `-type`, `-size`, `-mtime` with value inputs.
- **Centre:** the tree (`~/data/...`) with each file as a row showing name, size bar and "modified N days ago". Folders are rows too.
- **Right:** a results panel listing matches. A "walking" highlight sweeps through the tree top to bottom each time tests change (about 600ms), showing recursion.
- **Challenge card** and **Reset**.

### Props

```json
{
  "challenge": "big-files",
  "root": "~/data",
  "files": [
    { "path": "reports/q1.csv", "size": 14, "days": 40 },
    { "path": "reports/q2.csv", "size": 14, "days": 3 },
    { "path": "reports/notes.md", "size": 6, "days": 1 },
    { "path": "media/promo.mp4", "size": 2500000, "days": 90 },
    { "path": "logs/old.log", "size": 1500000, "days": 200 },
    { "path": "logs/today.log", "size": 20000, "days": 0 },
    { "path": "logs/archive/", "type": "d", "days": 300 }
  ],
  "challenges": {
    "big-files": { "prompt": "Find files bigger than 1 MiB.", "expect": ["media/promo.mp4", "logs/old.log"] },
    "csv": { "prompt": "Find every CSV file.", "expect": ["reports/q1.csv", "reports/q2.csv"] },
    "recent-logs": { "prompt": "Find .log files changed in the last 7 days.", "expect": ["logs/today.log"] }
  }
}
```

### Behaviour

- Implement: `-name` (glob with `*` and `?`, matching basename), `-type f|d`, `-size +N[k|M]` / `-N`, and `-mtime +N` / `-N`, using GNU rounding: sizes round **up** to the unit before comparing.
- For each test chip, the rows that fail it get a strike-through, slide right, and fade to 30% with a small label of the failing test (`✗ -size +1M`). Rows passing all tests glow and fly a copy into the results panel.
- **Quote teaching moment:** if the learner types the name pattern without quotes (a toggle "quoted?" next to `-name`), show a warning ribbon: "Shell would expand *.csv here first", and demonstrate it by replacing the chip with the expanded names from a pretend current folder.
- **Check** compares results with the challenge.

### Session outcomes

| Outcome | When | correct |
| --- | --- | --- |
| `solved` | Results match | true → `complete()` |
| `included-dirs` | Results include a directory where files were expected | false |
| `size-sign` | Used `-1M` instead of `+1M`, or vice versa | false |
| `unquoted-glob` | Checked with an unquoted `-name` | false |
| `wrong` | Anything else | false |

### Acceptance

- `-type f -size +1M` leaves exactly `promo.mp4` and `old.log`.
- Removing a chip restores the dropped rows with a reverse animation.
- All controls are keyboard reachable, and results are announced in `aria-live`.

---

## 4. Lab 7.2: `linux-find-archive`

<!-- FILE labs/linux-find-archive/lab.yaml -->
```yaml
apiVersion: labs/v1
kind: Lab
metadata:
  slug: linux-find-archive
  title: Back it up
  description: Use find to locate files by name and size, check disk usage, then archive, inspect and restore a folder with tar.
  tags: [linux, find, tar, backup]
  difficulty: beginner
  estimatedMinutes: 20
runtime:
  type: terminal
  image: linux-git
  limits: { idleTimeoutMinutes: 30 }
init:
  - run: |
      rm -rf ~/data ~/restore ~/backup.tar.gz ~/csv-list.txt ~/big-files.txt
      mkdir -p ~/data/reports ~/data/logs ~/data/media
      printf 'quarter,revenue\nQ1,100\n' > ~/data/reports/q1.csv
      printf 'quarter,revenue\nQ2,140\n' > ~/data/reports/q2.csv
      echo "draft notes" > ~/data/reports/notes.md
      head -c 2500000 /dev/zero > ~/data/media/promo.mp4
      head -c 1500000 /dev/zero > ~/data/logs/old.log
      head -c 20000 /dev/zero > ~/data/logs/today.log
ui:
  cwd: /home/user
  cheatsheet:
    - title: find
      items:
        - { cmd: "find DIR -name \"*.csv\"", desc: "By name (quote the pattern!)" }
        - { cmd: find DIR -type f -size +1M, desc: "Files bigger than 1 MiB" }
    - title: Space
      items:
        - { cmd: du -sh DIR/*, desc: "Size of each item" }
        - { cmd: df -h, desc: "How full the disks are" }
    - title: tar
      items:
        - { cmd: tar -czf out.tar.gz -C DIR folder, desc: "Create" }
        - { cmd: tar -tzf out.tar.gz, desc: "List contents" }
        - { cmd: tar -xzf out.tar.gz -C DEST, desc: "Extract into DEST" }
steps:
  - id: look
    title: Survey the data
    instructions: |
      Explore `~/data`. Which folder takes up the most space?
    cmds: [tree ~/data, du -sh ~/data/*, df -h]

  - id: csv
    title: Find every CSV
    instructions: |
      Use `find` to list every **`.csv`** file under `~/data`, and save the list to
      **`~/csv-list.txt`**.
    checks:
      - type: file.contains
        path: ~/csv-list.txt
        pattern: 'reports/q1\.csv$'
        title: q1.csv is listed
        fail: "csv-list.txt doesn't list q1.csv. Try `find ~/data -name \"*.csv\"` first."
      - type: file.contains
        path: ~/csv-list.txt
        pattern: 'reports/q2\.csv$'
        title: q2.csv is listed
        fail: "csv-list.txt doesn't list q2.csv."
      - type: script.custom
        title: Only CSV files are listed
        script: |
          ! grep -qv '\.csv$' ~/csv-list.txt
        fail: "csv-list.txt contains something that isn't a .csv file. Check your -name pattern."
    hints:
      - "`find` takes a folder, then tests like `-name`."
      - "Quote the pattern so the shell doesn't expand it: `-name \"*.csv\"`."
      - "`find ~/data -name \"*.csv\" > ~/csv-list.txt`"
    solution: find ~/data -name "*.csv" > ~/csv-list.txt

  - id: big
    title: Hunt the big files
    instructions: |
      List every **file** under `~/data` that's **bigger than 1 MiB**, and save the list to
      **`~/big-files.txt`**.
    checks:
      - type: file.contains
        path: ~/big-files.txt
        pattern: 'promo\.mp4$'
        title: promo.mp4 is listed
        fail: "big-files.txt doesn't list promo.mp4. Use `-size +1M`."
      - type: file.contains
        path: ~/big-files.txt
        pattern: 'old\.log$'
        title: old.log is listed
        fail: "big-files.txt doesn't list old.log."
      - type: script.custom
        title: No small files listed
        script: |
          ! grep -Eq 'today\.log|\.csv|notes\.md' ~/big-files.txt
        fail: "big-files.txt lists a file that's under 1 MiB. `+1M` means *more than* 1 MiB."
    hints:
      - "`-size +1M` means bigger than 1 MiB. `-type f` keeps only files."
      - "`find ~/data -type f -size +1M > ~/big-files.txt`"
    solution: find ~/data -type f -size +1M > ~/big-files.txt

  - id: backup
    title: Archive the reports
    instructions: |
      Create a gzip-compressed archive **`~/backup.tar.gz`** of the **`reports`** folder.
      Inside the archive, paths should start with **`reports/`** (not `home/user/data/...`).
      Use `-C ~/data` so tar packs from inside `~/data`.

      Then peek inside with `tar -tzf`.
    checks:
      - type: file.exists
        path: ~/backup.tar.gz
        title: backup.tar.gz exists
        fail: "~/backup.tar.gz doesn't exist yet. Create it with `tar -czf ~/backup.tar.gz -C ~/data reports`."
      - type: script.custom
        title: The archive contains reports/q1.csv
        script: |
          tar -tzf ~/backup.tar.gz 2>/dev/null | grep -qx 'reports/q1.csv'
        fail: "The archive doesn't contain reports/q1.csv at its top level. Run `tar -tzf ~/backup.tar.gz` to see what's inside. Did you use `-C ~/data reports`?"
    hints:
      - "c = create, z = gzip, f = filename (always last before the name)."
      - "`-C ~/data` changes into ~/data before packing."
      - "`tar -czf ~/backup.tar.gz -C ~/data reports`"
    solution: tar -czf ~/backup.tar.gz -C ~/data reports

  - id: restore
    title: Restore it somewhere else
    instructions: |
      Pretend disaster struck. Extract your archive into a new folder **`~/restore`**,
      so you end up with `~/restore/reports/q1.csv`.
    checks:
      - type: file.equals
        path: ~/restore/reports/q1.csv
        content: |
          quarter,revenue
          Q1,100
        title: q1.csv restored intact
        fail: "~/restore/reports/q1.csv is missing or different. `mkdir -p ~/restore`, then `tar -xzf ~/backup.tar.gz -C ~/restore`."
    hints:
      - "Extract is `x`. `-C` picks the destination folder, which must exist."
      - "`mkdir -p ~/restore && tar -xzf ~/backup.tar.gz -C ~/restore`"
    solution: mkdir -p ~/restore && tar -xzf ~/backup.tar.gz -C ~/restore

  - id: packages
    title: "Bonus: what's installed?"
    instructions: |
      The sandbox has no internet, so you can't `apt install` here, but you can see what's
      installed. Is `git` installed? Which version of `tar`? This step isn't graded.
    cmds: [apt list --installed 2>/dev/null | head, dpkg -l | grep -w git, tar --version | head -1]
```

---

## 5. Quiz 7.3: Find and tar

```yaml
passScore: 70
maxAttempts: null
shuffleQuestions: true
showAnswers: true
questions:
  - type: single
    prompt: "Why should you quote the pattern in `find . -name \"*.log\"`?"
    options: ["Quotes make find search faster", "Without quotes the shell may expand `*.log` using the current folder before find runs", "find only accepts quoted arguments", "Quotes make the search case-insensitive"]
    correct: [1]
    explanation: "The shell expands unquoted globs first. Quoting passes the literal pattern to `find`, which then matches it in every folder it visits."

  - type: single
    prompt: "In `tar -czf backup.tar.gz reports`, what do `c`, `z` and `f` mean?"
    options: ["copy, zip, folder", "create, gzip-compress, archive filename follows", "compress, zero-padding, force", "check, zip, file list"]
    correct: [1]
    explanation: "`c` creates, `z` compresses with gzip, and `f` says the next argument is the archive's filename."

  - type: text
    prompt: "Which single `tar` flag lists an archive's contents without extracting it?"
    accepted: ["t", "-t", "--list"]
    explanation: "`t` (lisT). Use it as `tar -tzf archive.tar.gz` to peek before extracting."

  - type: single
    prompt: "What's the relationship between `apt` and `dpkg`?"
    options: ["They're competing tools from different distros", "`dpkg` installs single .deb files; `apt` finds, downloads and installs packages plus their dependencies using dpkg", "`apt` is only for removing packages", "`dpkg` downloads packages from the internet; `apt` installs them"]
    correct: [1]
    explanation: "`apt` is the high-level manager that talks to repositories and resolves dependencies. Under the hood it uses `dpkg` to install each `.deb`."

  - type: single
    prompt: "What does `find ~/data -type f -size +1M` print?"
    options: ["Folders bigger than 1 MiB", "Files smaller than 1 MiB", "Files bigger than 1 MiB, anywhere under ~/data", "Files exactly 1 MiB in ~/data only, not subfolders"]
    correct: [2]
    explanation: "`-type f` keeps files, `+1M` means more than 1 MiB, and `find` always searches subfolders recursively."
```
