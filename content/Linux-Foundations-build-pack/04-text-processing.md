# Section 4: Text processing

> Items: **4.1** Article · **4.2** Lab `linux-text-tools` · **4.3** Lab `log-detective` (existing, server-verified) · **4.4** Quiz
> Section description: Answer real questions from text files with small, composable tools.

---

## 1. Video script: "Answering questions with grep, sort, uniq and cut" (≈7 min)

### Audience snapshot

| | |
| --- | --- |
| **They already know** | Pipes, `>`/`>>`, `wc -l`, `head`, `cat`, `less`. They've seen `grep word` used once as a filter. |
| **Cover most** | (1) `grep` with `-i`, `-v`, `-c`, `-n`. (2) `cut -d, -f2` to pick a column. (3) `sort`, `sort -n`, `sort -r`, `sort -u`. (4) `uniq -c` and **why it needs sorted input**. (5) The famous "top N" pipeline: `cut | sort | uniq -c | sort -rn | head`. (6) `tail -n +2` to skip a header row. |
| **Ignore for now** | Full regex syntax (only `^`, `$`, `.` and `\.`), `sed`, advanced `awk` (show `awk '{print $1}'` once as "a more flexible cut"), `tr`, `paste`, `join`, `grep -P`. |
| **How to explain** | **An assembly line in a factory.** Raw text enters on a conveyor belt; each station does one job: `grep` is the inspector who removes items, `cut` is the knife that keeps one slice, `sort` lines things up, `uniq -c` counts identical neighbours. Always frame it as **a question first, then the pipeline**: "Which product sells the most?" Build every pipeline **one station at a time**, pressing Enter after each addition so viewers see the data change. |
| **Tone** | Detective. "We've got data; let's interrogate it." |

### Script

| Time | On screen | Narration |
| --- | --- | --- |
| 0:00 | Title card | "Linux is fantastic at answering questions about text. Today you'll learn five tools that, combined, can answer almost anything." |
| 0:15 | `cat orders.csv` | "Here's a small shop's order file. Comma-separated: id, city, product, status. Let's interrogate it." |
| 0:35 | Question card: "Which orders were refunded?" → `grep refund orders.csv` | "`grep` keeps only the lines that match. That's our inspector." |
| 1:00 | `grep -i REFUND`, `grep -c refund`, `grep -v refund`, `grep -n refund` | "Four options you'll use daily: `-i` ignores case, `-c` counts matching lines, `-v` inverts (keeps lines that *don't* match), `-n` shows line numbers." |
| 1:40 | Question: "Which cities do we ship to?" → `cut -d, -f2 orders.csv` | "`cut` slices out a column. `-d,` says the delimiter is a comma; `-f2` says field two." |
| 2:10 | The header `city` shows up; add `tail -n +2 orders.csv \| cut -d, -f2` | "The header snuck in. `tail -n +2` means start from line 2, which skips the header." |
| 2:35 | Add `\| sort`, then `\| sort -u` | "`sort` lines them up alphabetically. `sort -u` keeps one of each: the unique cities." |
| 3:05 | Question: "Which product sells most?" Build `cut -d, -f3` → `sort` → `uniq -c` | "Now the classic. Cut the product column, sort it, then `uniq -c` counts each run of identical lines." |
| 3:40 | Show `uniq -c` **without** sort → wrong counts | "Why sort first? `uniq` only collapses **neighbours**. Unsorted, `mouse` shows up three separate times. Always sort before uniq." |
| 4:15 | Add `\| sort -rn \| head -1` | "Then sort the counts numerically (`-n`) in reverse (`-r`), and take the top line. Mouse wins." |
| 4:45 | Assembly-line diagram of the full pipeline | "Read it like a factory line: skip the header, cut the column, sort, count, sort by count, take the top. Memorise this shape: it's the 'top N' pipeline and you'll use it forever." |
| 5:20 | `awk -F, '{print $3}' orders.csv` | "One more: `awk` is a more powerful `cut`. `$3` is the third field. We'll use it again in the capstone." |
| 5:45 | Show `log-detective` lab preview with an auth.log | "In the second lab you'll get **your own** randomly generated server logs. Your answers are checked on our server, so copying a friend's won't work." |
| 6:15 | Recap card | "grep filters, cut slices, sort orders, uniq counts, head trims. Snap them together." |
| 6:40 | Outro | "Let's go answer some questions." |

**Recording notes:** use the exact `orders.csv` from the lab so learners recognise it. Leave a 1-second pause after each new pipe stage.

---

## 2. Article 4.1: Slicing text with grep, sort, uniq and cut

- **title:** Slicing text with grep, sort, uniq and cut
- **summary:** Turn raw text into answers with small tools.
- **estimated_minutes:** 14 · **required:** true · **is_preview:** false

<!-- BLOCK type=markdown -->
````markdown
Logs, CSV exports, config files and command output are all just **lines of text**. Linux gives you small tools that each do one thing to those lines. Pipe them together and you can answer real questions in a single line.
````

<!-- BLOCK type=video provider=file url=https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/linux-foundations/videos/8c0d66a7-v4-grep-sort-uniq-cut.mp4 title="Answering questions with grep, sort, uniq and cut" -->

<!-- BLOCK type=markdown -->
````markdown
## The sample data

We'll use this file throughout. It's the same one you'll get in the lab:
````

<!-- BLOCK type=code language=text filename=orders.csv -->
```text
id,city,product,status
1,Pune,keyboard,paid
2,Delhi,mouse,refund
3,Pune,monitor,paid
4,Chennai,mouse,paid
5,Delhi,keyboard,paid
6,Pune,mouse,refund
7,Hyderabad,mouse,paid
8,Chennai,keyboard,paid
```

<!-- BLOCK type=markdown -->
````markdown
## grep: keep matching lines

| Command | What it does |
| --- | --- |
| `grep refund orders.csv` | Lines containing `refund` |
| `grep -i REFUND orders.csv` | Ignore upper/lower case |
| `grep -v refund orders.csv` | Lines that do **not** match |
| `grep -c refund orders.csv` | **Count** matching lines |
| `grep -n refund orders.csv` | Show line numbers |
| `grep '^1,' orders.csv` | `^` means "at the start of the line" |
| `grep 'paid$' orders.csv` | `$` means "at the end of the line" |

## cut: keep one column

```bash
cut -d, -f2 orders.csv        # -d, = comma-separated, -f2 = field 2 (city)
cut -d, -f2,3 orders.csv      # fields 2 and 3
```

To skip the header row, start from line 2:

```bash
tail -n +2 orders.csv | cut -d, -f2
```

## sort and uniq: order and count

| Command | What it does |
| --- | --- |
| `sort` | Sort alphabetically |
| `sort -n` | Sort **numerically** (so 10 comes after 9, not after 1) |
| `sort -r` | Reverse |
| `sort -u` | Sort and drop duplicates |
| `uniq` | Collapse **adjacent** duplicate lines |
| `uniq -c` | ...and prefix each with its count |
| `wc -l` | Count lines |
````

<!-- BLOCK type=callout tone=warning title="uniq only sees neighbours" -->
````markdown
`uniq` only merges duplicates that are **next to each other**. If the input isn't sorted, you get wrong counts. The rule: **always `sort` before `uniq`**.
````

<!-- BLOCK type=interactive slug=pipeline-builder width=wide aspect=16/9 title="Build a pipeline" caption="Add stages one at a time and watch the data change after each one. Can you find the best-selling product?" props={"challenge":"top-product"} -->

<!-- BLOCK type=markdown -->
````markdown
## The "top N" pipeline

This one shape answers "what's most common?" for almost any file:

```bash
tail -n +2 orders.csv | cut -d, -f3 | sort | uniq -c | sort -rn | head -3
```

| Stage | Output after this stage |
| --- | --- |
| `tail -n +2 orders.csv` | 8 data rows (header gone) |
| `cut -d, -f3` | One product name per line |
| `sort` | Same names, grouped together |
| `uniq -c` | `1 monitor`, `3 keyboard`, `4 mouse` (order by name) |
| `sort -rn` | Biggest count first |
| `head -3` | Top three |

## awk: a smarter cut

`awk` splits each line into fields `$1`, `$2`, … (on spaces by default, or with `-F,` for commas):

```bash
awk -F, '{ print $3 }' orders.csv          # like cut -d, -f3
awk '{ print $1 }' access.log              # first column of a space-separated log
```

You'll meet awk again in the capstone.
````

<!-- BLOCK type=callout tone=tip -->
````markdown
Build pipelines **one stage at a time**. Press **↑** to recall your last command, add `| next-tool`, and press Enter. If the output looks wrong, the problem is in the stage you just added.
````

<!-- BLOCK type=markdown -->
````markdown
## In the next labs you'll…

1. **Shop orders report:** count orders, pull refunds, list cities and find the best-selling product from `orders.csv`.
2. **Log detective:** investigate **your own** randomly generated server logs. The server recomputes the answer from your personal data, so every learner's answer is different.
````

---

## 3. Interactive animation spec: `pipeline-builder`

| Field | Value |
| --- | --- |
| **slug** | `pipeline-builder` |
| **title** | Build a pipeline |
| **description** | Drag tool "stations" onto a conveyor belt. After each station the intermediate output appears, so learners see exactly what each stage does. |
| **default_aspect** | `16/9` |
| **packages** | `motion` (plus `dragToZones` / `sortable` from the kit) |

### Learning goal

Learners see **intermediate results**: that `cut` slices a column, that `uniq -c` miscounts without `sort`, and that `sort -rn` orders counts.

### Layout

- **Left rail (25%): a palette of station chips.** `tail -n +2`, `grep refund`, `grep -v refund`, `cut -d, -f2`, `cut -d, -f3`, `sort`, `sort -u`, `sort -rn`, `uniq -c`, `head -1`, `wc -l`.
- **Top: the conveyor** with the source file chip (`orders.csv`), then station slots with arrows between them. The live command text below reads like `tail -n +2 orders.csv | cut -d, -f3 | sort | uniq -c`.
- **Below each station:** a collapsible output card showing that stage's lines (max 10; "+N more").
- **Right: a goal card** and a **Check** button.

### Props

```json
{
  "challenge": "top-product",
  "file": "orders.csv",
  "lines": [
    "id,city,product,status", "1,Pune,keyboard,paid", "2,Delhi,mouse,refund",
    "3,Pune,monitor,paid", "4,Chennai,mouse,paid", "5,Delhi,keyboard,paid",
    "6,Pune,mouse,refund", "7,Hyderabad,mouse,paid", "8,Chennai,keyboard,paid"
  ],
  "palette": ["tail -n +2", "grep refund", "grep -v refund", "cut -d, -f2", "cut -d, -f3", "sort", "sort -u", "uniq -c", "sort -rn", "head -1", "wc -l"],
  "goals": {
    "top-product": { "prompt": "Find the best-selling product (one line, with its count).", "expect": ["4 mouse"] },
    "cities": { "prompt": "List each city once, alphabetically, without the header.", "expect": ["Chennai", "Delhi", "Hyderabad", "Pune"] },
    "refund-count": { "prompt": "How many refunded orders are there?", "expect": ["2"] }
  }
}
```

Compare expected output after trimming leading spaces (`uniq -c` pads).

### Behaviour

- Each station is a pure JS function over `string[]`: implement `tail -n +2`, `grep` (substring, `-v`), `cut` (split by delimiter), `sort` (locale-insensitive; `-n`, `-r`, `-u`), `uniq -c` (adjacent only, with GNU-style `%7d ` padding), `head -N`, `wc -l`.
- When a station is added, its output card **slides down**. Lines that were removed fade out, and new lines (such as counts) fade in. motion `layout` animations make lines reorder smoothly on `sort`.
- **Teaching trap:** if `uniq -c` is placed without a preceding `sort`, the card shows the duplicated runs with an amber badge "unsorted input: counts split!" and highlights the repeated `mouse` lines.
- Stations can be reordered (sortable) and removed (× button).
- **Check** compares the last stage's output with the goal. Success → `celebrate()`; failure → `shake()` and a hint.

### Session outcomes

| Outcome | When | correct |
| --- | --- | --- |
| `solved` | Output matches the goal | true → `complete()` |
| `uniq-unsorted` | Checked with `uniq -c` not after a `sort` | false |
| `header-included` | Output includes `product`, `city` or `status` | false |
| `wrong-column` | The `cut` field doesn't match the goal's column | false |
| `wrong-answer` | Anything else | false |

### Acceptance

- `cut -d, -f3 | uniq -c` without sort shows split counts and the amber badge.
- The correct pipeline `tail -n +2 | cut -d, -f3 | sort | uniq -c | sort -rn | head -1` produces `4 mouse`.
- Keyboard: the palette chip has focus, Enter appends it, and Delete removes the focused station.

---

## 4. Lab 4.2: `linux-text-tools`

<!-- FILE labs/linux-text-tools/lab.yaml -->
```yaml
apiVersion: labs/v1
kind: Lab
metadata:
  slug: linux-text-tools
  title: Shop orders report
  description: Use grep, cut, sort, uniq and wc to answer business questions from a CSV file.
  tags: [linux, cli, text-processing, grep]
  difficulty: beginner
  estimatedMinutes: 20
runtime:
  type: terminal
  image: linux-git
  limits: { idleTimeoutMinutes: 30 }
init:
  - run: |
      rm -rf ~/shop
      mkdir -p ~/shop
      cat > ~/shop/orders.csv <<'EOF'
      id,city,product,status
      1,Pune,keyboard,paid
      2,Delhi,mouse,refund
      3,Pune,monitor,paid
      4,Chennai,mouse,paid
      5,Delhi,keyboard,paid
      6,Pune,mouse,refund
      7,Hyderabad,mouse,paid
      8,Chennai,keyboard,paid
      EOF
ui:
  cwd: /home/user/shop
  cheatsheet:
    - title: Filter
      items:
        - { cmd: grep word file, desc: "Lines containing word" }
        - { cmd: grep -v word file, desc: "Lines NOT containing word" }
        - { cmd: grep -c word file, desc: "Count matching lines" }
    - title: Slice
      items:
        - { cmd: "tail -n +2 file", desc: "Skip the header (start at line 2)" }
        - { cmd: "cut -d, -f2", desc: "Keep comma-separated field 2" }
    - title: Order and count
      items:
        - { cmd: sort -u, desc: "Sort and remove duplicates" }
        - { cmd: sort | uniq -c, desc: "Count each value" }
        - { cmd: sort -rn | head -1, desc: "Biggest count first, top line" }
        - { cmd: wc -l, desc: "Count lines" }
steps:
  - id: explore
    title: Meet the data
    instructions: |
      `orders.csv` has one header line and one line per order: **id, city, product, status**.
      Have a look.
    cmds: [cat orders.csv, head -3 orders.csv, wc -l orders.csv]

  - id: count
    title: Count the orders
    instructions: |
      How many **orders** are there? Don't count the header line.
      Save just the number to **`count.txt`**.
    checks:
      - type: file.equals
        path: ~/shop/count.txt
        content: "8"
        title: count.txt says 8
        fail: "count.txt should contain just the number of orders, without the header. `wc -l orders.csv` counts the header too. Skip it with `tail -n +2`."
    hints:
      - "`wc -l` counts lines, but line 1 is the header."
      - "`tail -n +2 orders.csv` prints everything from line 2."
      - "`tail -n +2 orders.csv | wc -l > count.txt`"
    solution: tail -n +2 ~/shop/orders.csv | wc -l > ~/shop/count.txt

  - id: refunds
    title: Pull the refunds
    instructions: |
      Save every order line whose status is **refund** into **`refunds.txt`**, exactly as it
      appears in the file.
    checks:
      - type: file.equals
        path: ~/shop/refunds.txt
        content: |
          2,Delhi,mouse,refund
          6,Pune,mouse,refund
        title: refunds.txt has the two refund lines
        fail: "refunds.txt should hold exactly the two refund lines. Try `grep refund orders.csv` first and look at the output."
    hints:
      - "Which tool keeps only matching lines?"
      - "`grep refund orders.csv > refunds.txt`"
    solution: grep refund ~/shop/orders.csv > ~/shop/refunds.txt

  - id: cities
    title: List the cities
    instructions: |
      Write each **city** we ship to into **`cities.txt`**: one per line, **alphabetical**,
      **no duplicates**, and **no header**.
    checks:
      - type: file.equals
        path: ~/shop/cities.txt
        content: |
          Chennai
          Delhi
          Hyderabad
          Pune
        title: cities.txt is unique and sorted
        fail: "cities.txt should be Chennai, Delhi, Hyderabad, Pune, one per line. Build it in stages: `tail -n +2`, then `cut -d, -f2`, then `sort -u`."
    hints:
      - "City is field 2. `cut -d, -f2` picks it."
      - "`sort -u` sorts and removes duplicates in one go."
      - "`tail -n +2 orders.csv | cut -d, -f2 | sort -u > cities.txt`"
    solution: tail -n +2 ~/shop/orders.csv | cut -d, -f2 | sort -u > ~/shop/cities.txt

  - id: top-product
    title: Find the best-seller
    instructions: |
      Which **product** appears in the most orders? Build the "top N" pipeline and save the
      top line to **`top.txt`**. Either `mouse` or the `uniq -c` line like `4 mouse` is fine.
    checks:
      - type: file.contains
        path: ~/shop/top.txt
        pattern: '^[[:space:]]*([0-9]+[[:space:]]+)?mouse[[:space:]]*$'
        title: top.txt names the best-selling product
        fail: "top.txt doesn't name the best-seller. Pipeline: skip header, `cut -d, -f3`, `sort`, `uniq -c`, `sort -rn`, `head -1`."
    hints:
      - "Product is field 3. You need to count how often each one appears."
      - "`sort | uniq -c` counts. `sort -rn` puts the biggest count first."
      - "`tail -n +2 orders.csv | cut -d, -f3 | sort | uniq -c | sort -rn | head -1 > top.txt`"
    solution: tail -n +2 ~/shop/orders.csv | cut -d, -f3 | sort | uniq -c | sort -rn | head -1 > ~/shop/top.txt
```

---

## 5. Lab 4.3: `log-detective` (existing)

Reuse the existing `labs/log-detective/lab.yaml` as-is. In the course:

- **title:** Lab: Log detective
- **summary:** Your own seeded log files, graded on the server.
- **estimated_minutes:** 20 · **required:** true

Check before publishing that its `cheatsheet` includes `grep`, `cut`/`awk '{print $1}'`, `sort | uniq -c | sort -rn` and `head`, to match this article. Add them if they're missing.

---

## 6. Quiz 4.4: Text tools

```yaml
passScore: 70
maxAttempts: null
shuffleQuestions: true
showAnswers: true
questions:
  - type: code_output
    prompt: "What does this print?"
    code: |
      printf 'b\na\nb\n' | sort -u | wc -l
    codeLanguage: bash
    accepted: ["2"]
    explanation: "`sort -u` leaves `a` and `b`, one of each, and `wc -l` counts 2 lines."

  - type: single
    prompt: "Why do we almost always `sort` before `uniq -c`?"
    options: ["`uniq` is faster on sorted input", "`uniq` only merges duplicates that are next to each other", "`uniq -c` sorts its output by count", "`sort` removes the header"]
    correct: [1]
    explanation: "`uniq` compares each line only with the one before it. Unsorted, the same value appears in several separate runs and is counted several times."

  - type: single
    prompt: "In a comma-separated file, what does `cut -d, -f2` print?"
    options: ["The first two characters of each line", "The second line", "The second comma-separated field of each line", "Every line except the second"]
    correct: [2]
    explanation: "`-d,` sets the delimiter to a comma, and `-f2` picks field 2 on every line."

  - type: code_output
    prompt: "What does this print?"
    code: |
      printf 'apple\nbanana\ncherry\n' | grep -c an
    codeLanguage: bash
    accepted: ["1"]
    explanation: "Only `banana` contains `an`. `-c` prints the number of matching lines rather than the lines themselves."

  - type: multiple
    prompt: "Which commands print the lines of `app.log` that do **not** contain `debug`? Select all that apply."
    options: ["`grep -v debug app.log`", "`grep -i debug app.log`", "`grep -vi debug app.log`", "`grep -n debug app.log`"]
    correct: [0, 2]
    explanation: "`-v` inverts the match. `-vi` also inverts (and ignores case, so it drops `DEBUG` too). `-i` and `-n` alone still print matching lines."
```
