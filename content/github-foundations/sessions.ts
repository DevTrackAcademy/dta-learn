// GitHub Foundations: interactive practice sessions, one per section (2–9).
//
// Each session sits just before its section quiz and practises the section's
// ideas hands-on. They are OPTIONAL (required: false) so existing learners'
// completion and certificate rules don't change; flip `required` per item in
// Studio if you want them to count.
//
// `interactive_id` values are animation slugs from content/interactives/
// (scripts/seed.ts resolves them). Outcome keys in `feedback` match what each
// animation reports (see its interactive.json description).
//
// Deploy to an existing database without touching anything else:
//   npm run seed -- --sync-sessions

import type { SeedItem } from "../courses";

type SessionItem = Extract<SeedItem, { kind: "session" }>;

const SETTINGS = { allowSkip: false, completion: "required_scenes" as const, celebrate: true };

const fb = (tone: "correct" | "incorrect" | "neutral", md: string, hint?: string) => ({ tone, md, ...(hint ? { hint } : {}) });

// ─────────────────────────────────────────────────────────────── Section 2
export const practiceCommitsUndo: SessionItem = {
  kind: "session",
  title: "Practice: stage, commit and undo",
  summary: "Stage exactly the right files, then pick the right undo in four situations.",
  minutes: 10,
  required: false,
  settings: SETTINGS,
  scenes: [
    {
      id: "stage-the-fix",
      type: "interactive",
      title: "Commit only the fix",
      prompt_md: "Get **app.js** and **app.test.js** into the next commit, and keep your scratch notes out of it.",
      interactive_id: "staging-sorter",
      concept: "Staging area",
      hints: ["Only what's in the **staging area** goes into a commit. Look there before you commit.", "The fix and its test belong together; `notes.txt` is yours alone."],
      takeaway_md: "`git add` chooses what goes into the next commit, so one commit can hold exactly one idea, even when other files have changed too.",
      feedback: {
        correct: fb("correct", "A focused commit: the fix and its test travel together, and `notes.txt` stayed in your working directory. That's what the staging area is for."),
        "nothing-staged": fb("incorrect", "`git commit` only records what's **staged**. Nothing was staged, so there was nothing to commit.", "Drag files into the staging area first (that's `git add`)."),
        "staged-scratch": fb("incorrect", "Your scratch notes would end up in the project history for everyone to see. Staging lets you leave a changed file out of a commit.", "Move notes.txt back to the working directory."),
        "missing-test": fb("incorrect", "The fix is staged but its test isn't. Committing them separately splits one idea into two commits, and the first one has no test.", "app.test.js belongs with app.js."),
        "missing-fix": fb("incorrect", "The test is staged, but the code it tests isn't. That commit would contain a failing test.", "Stage app.js too."),
      },
    },
    {
      id: "pick-the-undo",
      type: "interactive",
      title: "Pick the right undo",
      prompt_md: "Four situations. Pick the command, then watch what it actually does to the history.",
      interactive_id: "undo-picker",
      concept: "Undoing changes",
      hints: [
        "First question every time: has the commit been **pushed**? If teammates have it, only one command is safe.",
        "Uncommitted edits → `restore`. Last commit, not pushed → `--amend` or `reset --soft`. Already pushed → `revert`.",
      ],
      takeaway_md: "**Revert shared history, don't rewrite it.** `restore` throws away uncommitted edits, `--amend` fixes the last commit, `reset --soft` undoes a commit but keeps its changes, and `revert` safely undoes a pushed commit with a new one.",
      feedback: {
        correct: fb("correct", "Right tool, no side effects. Check the history: only what you meant to change has changed."),
        "rewrote-shared-history": fb(
          "incorrect",
          "That command **rewrote a commit your teammates already have**. Their history and yours no longer match, and the next push or pull turns into a mess.",
          "Once a commit is pushed, undo it with a new commit instead of replacing it.",
        ),
        "lost-work": fb("incorrect", "`git reset --hard` deleted changes, and it doesn't ask first. That work is gone.", "Is there a command that undoes the commit but **keeps** what was in it?"),
        "wrong-tool": fb("incorrect", "That command does something real, just not what this situation needs. Look at what changed in the history and the working directory.", "Match the command to where the change lives: uncommitted edits, the last commit, or a commit deep in the history."),
      },
    },
    {
      id: "check-staged-diff",
      type: "check",
      title: "Quick check",
      concept: "Inspecting changes",
      question: {
        type: "single",
        prompt: "Before committing, you want to see **only the changes you've staged**. Which command?",
        options: [
          { id: "a", text: "`git diff`" },
          { id: "b", text: "`git diff --staged`" },
          { id: "c", text: "`git status`" },
          { id: "d", text: "`git log --oneline`" },
        ],
        correct: ["b"],
        explanation: "`git diff` shows unstaged changes; `git diff --staged` shows what the next commit will contain.",
      },
      feedback: {
        "opt:b": fb("correct", "Yes. `--staged` shows exactly what the next commit will record."),
        "opt:a": fb("incorrect", "Plain `git diff` shows the changes you **haven't** staged yet."),
        "opt:c": fb("incorrect", "`git status` lists which files changed, but not the changes inside them."),
        "opt:d": fb("incorrect", "`git log` shows commits that already exist, not what you're about to commit."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── Section 3
export const practiceMerges: SessionItem = {
  kind: "session",
  title: "Practice: merges and conflicts",
  summary: "Predict fast-forwards and merge commits, then resolve two real conflicts.",
  minutes: 10,
  required: false,
  settings: SETTINGS,
  scenes: [
    {
      id: "predict-merge",
      type: "interactive",
      title: "Fast-forward or merge commit?",
      prompt_md: "Predict what `git merge feature` does in each situation, then watch it happen.",
      interactive_id: "ff-or-merge",
      concept: "Fast-forward vs merge commit",
      layout: "split",
      hints: ["Look at **main** after the split point. Does it have commits that feature doesn't?", "If main hasn't moved, Git can just slide the pointer forward. If both moved, Git has to join them."],
      takeaway_md: "If main hasn't moved since the branch split, Git **fast-forwards** (it just moves the pointer). If both branches have new commits, Git creates a **merge commit** with two parents.",
      feedback: {
        correct: fb("correct", "You read the graph correctly. Whether main has its own new commits decides it."),
        "ff-but-diverged": fb("incorrect", "main has a commit of its own after the split, so there's no straight line from main to feature. A pointer can't slide over a fork.", "Count main's commits after the split."),
        "merge-but-linear": fb("incorrect", "main hasn't moved since feature branched off, so feature's commits sit directly ahead of main. Git only needs to move the pointer.", "Is there anything new on main for Git to combine?"),
      },
    },
    {
      id: "resolve-conflicts",
      type: "interactive",
      title: "Resolve the conflict",
      prompt_md: "Delete or keep each line so the file is correct, then finish the merge.",
      interactive_id: "conflict-resolver",
      concept: "Merge conflicts",
      hints: ["Every line that starts with `<<<<<<<`, `=======` or `>>>>>>>` has to go.", "settings.txt can only have one Theme line. app.js needs both imports."],
      takeaway_md: "To resolve a conflict: edit the file to the version you want (yours, theirs or both), **delete all three marker lines**, then `git add` and `git commit`.",
      feedback: {
        correct: fb("correct", "Clean file, no markers, and the merge commit is done. You can keep yours, keep theirs or combine them; what matters is the final file."),
        "markers-left": fb("incorrect", "Conflict markers are still in the file. Git would commit them, and the file would be broken.", "Delete every `<<<<<<<`, `=======` and `>>>>>>>` line."),
        "duplicate-setting": fb("incorrect", "Both Theme lines are still there, so the file sets the theme twice. Here you need to pick one side.", "The team chose the dark theme."),
        "lost-setting": fb("incorrect", "The file doesn't end up with the dark theme the team agreed on.", "Keep `Theme: dark` and drop `Theme: light`."),
        "deleted-content": fb("incorrect", "You deleted lines that weren't part of the conflict. Only the section between the markers needs a decision."),
        "dropped-a-change": fb("incorrect", "One branch's import is gone, so that feature would break. These two changes don't contradict each other; keep both.", "Combine them: keep both import lines."),
      },
    },
    {
      id: "check-different-lines",
      type: "check",
      title: "Quick check",
      concept: "Merge conflicts",
      question: {
        type: "single",
        prompt: "Two branches changed **different lines** of the same file. What happens when you merge them?",
        options: [
          { id: "a", text: "A merge conflict, because the same file changed" },
          { id: "b", text: "Git combines both changes automatically" },
          { id: "c", text: "Git keeps only the branch you're on" },
          { id: "d", text: "Git refuses to merge until you rebase" },
        ],
        correct: ["b"],
        explanation: "Conflicts only happen when both branches change the **same lines** (or one edits a file the other deleted).",
      },
      feedback: {
        "opt:b": fb("correct", "Right. Different lines merge cleanly; Git only stops when the same lines changed."),
        "opt:a": fb("incorrect", "Changing the same **file** isn't enough for a conflict. It takes changes to the same **lines**."),
        "opt:c": fb("incorrect", "A merge never silently throws away the other branch's work."),
        "opt:d": fb("incorrect", "There's nothing to refuse: Git can combine changes to different lines on its own."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── Section 4
export const practiceRemotes: SessionItem = {
  kind: "session",
  title: "Practice: in sync with GitHub",
  summary: "Fetch, pull and push your way to four goals, then order the GitHub Flow.",
  minutes: 12,
  required: false,
  settings: SETTINGS,
  scenes: [
    {
      id: "fetch-pull-push",
      type: "interactive",
      title: "Fetch, pull or push?",
      prompt_md: "Reach each goal with the right command. Watch both sides: your computer and GitHub.",
      interactive_id: "remote-sync",
      concept: "fetch, pull and push",
      hints: ["`fetch` only downloads into `origin/main`. `pull` is fetch **plus** merge into your branch.", "When a push is rejected, get your teammate's work first, then push again."],
      takeaway_md: "`fetch` downloads without touching your work, `pull` = fetch + merge, `push` uploads. A rejected push means someone pushed first: **pull, then push**. Never `--force` a shared branch.",
      feedback: {
        correct: fb("correct", "Goal reached, and nobody's work was lost."),
        "pull-not-fetch": fb("incorrect", "`git pull` also **merged** the commit into your main and changed your files. The goal was only to look.", "Which command downloads without merging?"),
        "fetch-not-pull": fb("incorrect", "`fetch` updated `origin/main`, but your own main still doesn't have the commit.", "You need fetch **and** merge in one command."),
        "wrong-direction": fb("incorrect", "That command brings work **down** from GitHub. Your commit needs to go **up**."),
        "push-rejected": fb("neutral", "GitHub rejected the push: the remote has commits you don't have yet, and Git won't overwrite them.", "Pull first, then push."),
        "force-deleted-work": fb("incorrect", "`--force` replaced GitHub's main with yours and **deleted your teammate's commit**. That's why force-pushing shared branches is dangerous.", "Combine their work with yours first (pull), then push normally."),
      },
    },
    {
      id: "order-flow",
      type: "interactive",
      title: "Put the GitHub Flow in order",
      prompt_md: "Arrange the six steps, then check. Steps in the right place light up.",
      interactive_id: "flow-order",
      concept: "GitHub Flow",
      hints: ["Everything starts with a branch.", "A pull request is where review happens, so review comes before merge."],
      takeaway_md: "**Branch → commit → pull request → review → merge → delete the branch.** main stays deployable because changes only reach it after review.",
      feedback: {
        correct: fb("correct", "That's the GitHub Flow. Every change gets a branch and a review before it reaches main."),
        "branch-not-first": fb("incorrect", "In the GitHub Flow, work never starts on main. What do you need before your first commit?"),
        "pr-before-commits": fb("incorrect", "A pull request proposes **commits** you've already made. There's nothing to propose yet."),
        "merge-before-review": fb("incorrect", "Merging first would put unreviewed code on main. The pull request exists so people can review before the merge.", "Swap review and merge."),
        "delete-too-early": fb("incorrect", "A branch is cleaned up once its work is merged, not before."),
        "out-of-order": fb("incorrect", "Close. Check the steps that didn't light up: what has to happen before each one?"),
      },
    },
    {
      id: "clone-fork-template",
      type: "interactive",
      title: "Clone, fork or template?",
      prompt_md: "Pick the right kind of copy for each situation.",
      interactive_id: "scenario-picker",
      concept: "Clone, fork, template",
      props: {
        eyebrow: "Which copy do you need?",
        options: [
          { id: "clone", label: "Clone", desc: "A copy on your computer, full history, linked via origin" },
          { id: "fork", label: "Fork", desc: "Your own copy on GitHub, linked to the original" },
          { id: "template", label: "Template", desc: "A new repo with the same files and a fresh history" },
        ],
        rounds: [
          { scenario: "You've been added to your team's repository and want to **work on it on your computer**.", answer: "clone", why: "You already have write access, so a clone is all you need." },
          { scenario: "You want to fix a bug in an open-source project where you **don't have write access**.", answer: "fork", why: "Fork it, push to your fork, then open a pull request to the original (the upstream)." },
          { scenario: "Your company has a starter repo. You want a **new project** with the same files but **none of its history**.", answer: "template", why: "Use this template creates a new repository with the files and a fresh history." },
        ],
      },
      takeaway_md: "**Clone**: a local copy to work on. **Fork**: your own GitHub copy, to contribute where you can't push. **Template**: a fresh repository from a starter, with no history.",
      feedback: {
        correct: fb("correct", "That's the right copy for the job."),
        "chose:clone": fb("incorrect", "A clone lives on your computer and keeps pointing at the original. It doesn't give you anywhere on GitHub to push, or a fresh start.", "Where does the copy need to live, and do you need the history?"),
        "chose:fork": fb("incorrect", "A fork is for contributing back to someone else's project. It keeps the full history and stays linked to the original."),
        "chose:template": fb("incorrect", "A template starts a **new, unrelated** project with no history, so you couldn't contribute back with it."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── Section 5
export const practiceRepoFiles: SessionItem = {
  kind: "session",
  title: "Practice: what goes where in a repository",
  summary: "Match community health files to their jobs and work out who CODEOWNERS asks to review.",
  minutes: 8,
  required: false,
  settings: SETTINGS,
  scenes: [
    {
      id: "match-files",
      type: "interactive",
      title: "Match each file to its job",
      prompt_md: "Drag each file onto the job it does. Correct matches light up when you check.",
      interactive_id: "match-zones",
      concept: "Community health files",
      props: {
        eyebrow: "Which file does this job?",
        monoItems: true,
        zones: [
          { id: "readme", label: "The project's front page: what it is and how to use it" },
          { id: "license", label: "What others may legally do with the code" },
          { id: "contributing", label: "How to contribute; linked when people open issues and PRs" },
          { id: "security", label: "How to report a vulnerability privately" },
          { id: "codeowners", label: "Who is automatically asked to review changes" },
          { id: "prtemplate", label: "Pre-fills the description of new pull requests" },
          { id: "workflow", label: "Runs automation on pushes and pull requests" },
        ],
        items: [
          { id: "security", label: "SECURITY.md", zone: "security" },
          { id: "readme", label: "README.md", zone: "readme" },
          { id: "codeowners", label: "CODEOWNERS", zone: "codeowners" },
          { id: "workflow", label: ".github/workflows/ci.yml", zone: "workflow" },
          { id: "license", label: "LICENSE", zone: "license" },
          { id: "prtemplate", label: ".github/pull_request_template.md", zone: "prtemplate" },
          { id: "contributing", label: "CONTRIBUTING.md", zone: "contributing" },
        ],
      },
      hints: ["Start with the ones you're sure of. Correct matches stay lit after you check.", "Anything under `.github/workflows/` is GitHub Actions."],
      takeaway_md: "GitHub recognises **community health files** (README, LICENSE, CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, SUPPORT) plus CODEOWNERS, templates and workflows in `.github/`. An organization's `.github` repository can provide defaults for all its repos.",
      feedback: {
        correct: fb("correct", "All seven matched. Insights → Community standards shows which of these a public repo is missing."),
        incomplete: fb("neutral", "Everything you've placed so far is right. Place the remaining files."),
        "wrong:security": fb("incorrect", "SECURITY.md tells people how to report vulnerabilities **privately**, so they aren't disclosed in a public issue."),
        "wrong:codeowners": fb("incorrect", "CODEOWNERS maps paths to people or teams, who are then **automatically requested as reviewers**."),
        "wrong:contributing": fb("incorrect", "CONTRIBUTING.md explains how to contribute; GitHub links to it when someone opens an issue or pull request."),
        "wrong:license": fb("incorrect", "LICENSE is the legal one. Without it, nobody else may legally reuse the code."),
        "wrong:readme": fb("incorrect", "README.md is the front page people see first."),
        "wrong:prtemplate": fb("incorrect", "The pull request template pre-fills the description box of new PRs."),
        "wrong:workflow": fb("incorrect", "Files in `.github/workflows/` are GitHub Actions workflows: automation."),
      },
    },
    {
      id: "codeowners-wins",
      type: "interactive",
      title: "Who reviews this change?",
      prompt_md: "Read the CODEOWNERS file, then pick who is automatically asked to review each pull request.",
      interactive_id: "scenario-picker",
      concept: "CODEOWNERS",
      props: {
        eyebrow: "Who gets the review request?",
        options: [
          { id: "core", label: "@octo-org/core-team" },
          { id: "docs", label: "@docs-team" },
          { id: "design", label: "@design-team" },
        ],
        rounds: [
          { scenario: "A pull request changes `src/app.js`.", code: "# .github/CODEOWNERS\n*        @octo-org/core-team\n/docs/   @docs-team\n*.css    @design-team", answer: "core", why: "Only `*` matches src/app.js, so the core team is asked." },
          { scenario: "A pull request changes `docs/intro.md`.", code: "# .github/CODEOWNERS\n*        @octo-org/core-team\n/docs/   @docs-team\n*.css    @design-team", answer: "docs", why: "`*` and `/docs/` both match. The last matching line wins: @docs-team." },
          { scenario: "A pull request changes `docs/theme.css`.", code: "# .github/CODEOWNERS\n*        @octo-org/core-team\n/docs/   @docs-team\n*.css    @design-team", answer: "design", why: "All three lines match, and `*.css` comes last, so @design-team wins." },
        ],
      },
      hints: ["Find **every** line whose pattern matches the file.", "When several lines match, the **last** one in the file wins."],
      takeaway_md: "In CODEOWNERS, **the last matching pattern wins**. Code owners are requested as reviewers automatically, and branch protection can require their approval.",
      feedback: {
        correct: fb("correct", "Right: find every matching line, and the last one wins."),
        "chose:core": fb("incorrect", "`*` matches every file, but it's the **first** line. A later line that also matches takes over.", "Is there a later line that matches this path too?"),
        "chose:docs": fb("incorrect", "`/docs/` only matches files inside docs/, and even then a later matching line would win.", "Check the lines below `/docs/`."),
        "chose:design": fb("incorrect", "`*.css` only matches CSS files."),
      },
    },
    {
      id: "check-license",
      type: "check",
      title: "Quick check",
      concept: "Community health files",
      question: {
        type: "single",
        prompt: "A public repository has **no LICENSE file**. What may other people legally do with the code?",
        options: [
          { id: "a", text: "Anything. It's public." },
          { id: "b", text: "Very little: with no license, all rights are reserved" },
          { id: "c", text: "Use it in non-commercial projects only" },
          { id: "d", text: "Whatever the README says" },
        ],
        correct: ["b"],
        explanation: "No license means all rights reserved. Public visibility isn't permission to reuse.",
      },
      feedback: {
        "opt:b": fb("correct", "Right. If you want others to use your code, add a license."),
        "opt:a": fb("incorrect", "Public means people can **see** it, not that they may reuse it. That permission comes from a license."),
        "opt:c": fb("incorrect", "There's no default non-commercial permission. Without a license, nothing is granted."),
        "opt:d": fb("incorrect", "A README isn't a license. Without a LICENSE, all rights are reserved."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── Section 6
export const practicePullRequests: SessionItem = {
  kind: "session",
  title: "Practice: pull requests",
  summary: "See what each merge button leaves on main, and predict which issues close.",
  minutes: 9,
  required: false,
  settings: SETTINGS,
  scenes: [
    {
      id: "merge-buttons",
      type: "interactive",
      title: "Merge, squash or rebase?",
      prompt_md: "For each team rule, pick the merge button and check the history it leaves on main.",
      interactive_id: "merge-methods",
      concept: "Merge methods",
      hints: ["Count the commits each button leaves on main, and look for a merge commit.", "Squash = one commit. Merge commit = all commits + M. Rebase = all commits, no M."],
      takeaway_md: "**Create a merge commit** keeps every commit plus a merge commit (the default). **Squash and merge** combines them into one. **Rebase and merge** replays them on main with no merge commit.",
      feedback: {
        correct: fb("correct", "That history follows the team's rule."),
        "chose-merge": fb("incorrect", "A merge commit keeps all three branch commits **and** adds M. That's not one tidy commit, and it's not a straight line."),
        "chose-squash": fb("incorrect", "Squash combined everything into one commit, so the individual commits (and when the branch was merged) are gone."),
        "chose-rebase": fb("incorrect", "Rebase kept all three commits as new copies and added no merge commit, so there's no record of the merge and no single tidy commit."),
      },
    },
    {
      id: "closing-keywords",
      type: "interactive",
      title: "Does the issue close?",
      prompt_md: "Each pull request mentions issue #7. Predict what happens to the issue when it's merged.",
      interactive_id: "scenario-picker",
      concept: "Linking issues",
      props: {
        eyebrow: "When this PR is merged…",
        options: [
          { id: "closes", label: "Issue #7 closes", desc: "automatically, on merge" },
          { id: "open", label: "Issue #7 stays open", desc: "someone has to close it" },
        ],
        rounds: [
          { scenario: "The PR description says `Fixes #7`. It's merged into **main**, the default branch.", answer: "closes", why: "A closing keyword plus a merge into the default branch closes the issue." },
          { scenario: "The PR description says `Fixes #7`. It's merged into **develop**, which is not the default branch.", answer: "open", why: "Closing keywords only work when the PR is merged into the **default** branch." },
          { scenario: "The PR description says `Related to #7`. It's merged into **main**.", answer: "open", why: "“Related to” links the issue in the text but isn't a closing keyword." },
          { scenario: "A commit message in the PR says `resolves #7`. The PR is merged into **main**.", answer: "closes", why: "Closing keywords work in commit messages too: close, fix and resolve in any form." },
        ],
      },
      hints: ["Two things must both be true: a **closing keyword**, and a merge into the **default branch**.", "Keywords: close, closes, closed, fix, fixes, fixed, resolve, resolves, resolved."],
      takeaway_md: "Write `Fixes #7` (or close/resolve) in the PR description or a commit message, and the issue closes when the PR is merged **into the default branch**.",
      feedback: {
        correct: fb("correct", "Right prediction."),
        "chose:closes": fb("incorrect", "Not this time. Check both conditions: is it a closing keyword, and is the PR merged into the default branch?"),
        "chose:open": fb("incorrect", "This one does close: it uses a closing keyword and merges into the default branch."),
      },
    },
    {
      id: "check-review",
      type: "check",
      title: "Quick check",
      concept: "Code review",
      question: {
        type: "single",
        prompt: "A reviewer finds a bug that **must be fixed before** the pull request is merged. Which review should they submit?",
        options: [
          { id: "a", text: "Comment" },
          { id: "b", text: "Approve" },
          { id: "c", text: "Request changes" },
        ],
        correct: ["c"],
        explanation: "Request changes signals the PR must be fixed before merging; Comment gives feedback without blocking.",
      },
      feedback: {
        "opt:c": fb("correct", "Right. Request changes makes it clear the PR isn't ready."),
        "opt:a": fb("incorrect", "Comment gives feedback **without** approving or blocking. This bug needs to block the merge."),
        "opt:b": fb("incorrect", "Approve says the PR is ready to merge, which it isn't."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── Section 7
export const practiceModernDev: SessionItem = {
  kind: "session",
  title: "Practice: Actions and dev environments",
  summary: "Build a working CI workflow and choose between github.dev, Codespaces and dev containers.",
  minutes: 10,
  required: false,
  settings: SETTINGS,
  scenes: [
    {
      id: "build-workflow",
      type: "interactive",
      title: "Build a CI workflow",
      prompt_md: "Fill the blanks so the workflow runs the tests on every push. One piece doesn't belong.",
      interactive_id: "match-zones",
      concept: "Workflows",
      props: {
        eyebrow: "Complete .github/workflows/ci.yml",
        mode: "code",
        lines: [
          ["# .github/workflows/ci.yml"],
          ["name: CI"],
          ["on: [", { zone: "event", label: "Blank: the event" }, "]"],
          ["jobs:"],
          ["  test:"],
          ["    runs-on: ", { zone: "runner", label: "Blank: the runner" }],
          ["    steps:"],
          ["      - uses: ", { zone: "checkout", label: "Blank: first step" }],
          ["      - run: ", { zone: "install", label: "Blank: second step" }],
          ["      - run: ", { zone: "test", label: "Blank: third step" }],
        ],
        items: [
          { id: "npm-test", label: "npm test", zone: "test" },
          { id: "push", label: "push", zone: "event" },
          { id: "git-push", label: "git push", zone: null },
          { id: "checkout", label: "actions/checkout@v4", zone: "checkout" },
          { id: "ubuntu", label: "ubuntu-latest", zone: "runner" },
          { id: "npm-ci", label: "npm ci", zone: "install" },
        ],
      },
      hints: ["`on:` takes an **event** name, not a command you'd type.", "Steps run in order: get the code, install dependencies, then test."],
      takeaway_md: "A **workflow** (in `.github/workflows/`) runs on an **event**; each **job** runs on a **runner**; its **steps** run in order and are commands (`run:`) or actions (`uses:`).",
      feedback: {
        correct: fb("correct", "That workflow checks out the code, installs dependencies and runs the tests on every push, on an Ubuntu runner."),
        incomplete: fb("neutral", "What you've placed is right. Fill the remaining blanks."),
        "wrong:git-push": fb("incorrect", "`git push` is a command **you** run. The workflow listens for the **event** that a push creates, which is called `push`.", "That piece doesn't belong anywhere."),
        "wrong:push": fb("incorrect", "`push` is an event: it belongs after `on:`."),
        "wrong:ubuntu": fb("incorrect", "`ubuntu-latest` names the machine the job runs on: it goes after `runs-on:`."),
        "wrong:checkout": fb("incorrect", "The runner starts empty. `actions/checkout` has to run **first**, to get the code."),
        "wrong:npm-ci": fb("incorrect", "Dependencies have to be installed (`npm ci`) **before** the tests can run."),
        "wrong:npm-test": fb("incorrect", "Running the tests is the last step, after the code is checked out and dependencies are installed."),
      },
    },
    {
      id: "dev-environments",
      type: "interactive",
      title: "github.dev, Codespaces or dev container?",
      prompt_md: "Pick the right tool for each situation.",
      interactive_id: "scenario-picker",
      concept: "Codespaces vs github.dev",
      props: {
        eyebrow: "Which one fits?",
        options: [
          { id: "githubdev", label: "github.dev", desc: "Press . for a free browser editor. No terminal." },
          { id: "codespaces", label: "Codespaces", desc: "A cloud VM with a terminal: run, build, debug" },
          { id: "devcontainer", label: "Dev container", desc: ".devcontainer/devcontainer.json, for the team" },
          { id: "dotfiles", label: "Dotfiles", desc: "Your personal settings in every codespace" },
        ],
        rounds: [
          { scenario: "Fix a typo in the README from your browser, in under a minute, for free.", answer: "githubdev", why: "github.dev opens instantly and is enough for editing and committing." },
          { scenario: "A new contributor needs to **run the test suite and debug** without installing anything locally.", answer: "codespaces", why: "Running code needs compute and a terminal: that's a codespace." },
          { scenario: "Every new codespace for the repo should come with **Node 20 and ESLint** already installed, for everyone.", answer: "devcontainer", why: "The dev container, committed to the repo, defines the environment every codespace starts with." },
          { scenario: "**Your own** shell aliases should appear in every codespace you open, in any repo.", answer: "dotfiles", why: "Dotfiles are personal; the dev container is for the team." },
        ],
      },
      hints: ["Does the task need to **run** code? github.dev can't.", "Is the setting for **the whole team** (committed to the repo) or **just you**?"],
      takeaway_md: "**github.dev** for quick browser edits (no terminal). **Codespaces** to run, build and debug in a cloud VM. **Dev containers** define the team's environment; **dotfiles** carry your personal settings.",
      feedback: {
        correct: fb("correct", "Right tool."),
        "chose:githubdev": fb("incorrect", "github.dev has **no terminal and no compute**: it can't run, build or debug code, or install tools."),
        "chose:codespaces": fb("incorrect", "A codespace would work, but it's more than this needs, or it isn't the thing that **defines** the setup.", "Is there something lighter, or something that configures codespaces?"),
        "chose:devcontainer": fb("incorrect", "A dev container defines the environment for **everyone** on the repository. It's not a place to run code or keep personal settings."),
        "chose:dotfiles": fb("incorrect", "Dotfiles are **your** personal settings. They don't set up the environment for the team."),
      },
    },
    {
      id: "check-jobs",
      type: "check",
      title: "Quick check",
      concept: "Workflows",
      question: {
        type: "single",
        prompt: "A workflow has two jobs, `lint` and `test`, with no `needs:`. How do they run?",
        options: [
          { id: "a", text: "In parallel, at the same time" },
          { id: "b", text: "One after another, in the order written" },
          { id: "c", text: "Only `lint` runs" },
          { id: "d", text: "On the same runner, sharing files" },
        ],
        correct: ["a"],
        explanation: "Jobs run in parallel by default. `needs:` makes one job wait for another.",
      },
      feedback: {
        "opt:a": fb("correct", "Right. Add `needs: lint` to `test` if it should wait."),
        "opt:b": fb("incorrect", "That's the order of **steps** inside a job. Jobs run in parallel unless `needs:` says otherwise."),
        "opt:c": fb("incorrect", "Every job in the workflow runs."),
        "opt:d": fb("incorrect", "Each job gets its own runner. Jobs don't share a machine."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── Section 8
export const practiceProjects: SessionItem = {
  kind: "session",
  title: "Practice: plan with GitHub Projects",
  summary: "Choose the right layout and the right way to organise issues.",
  minutes: 6,
  required: false,
  settings: SETTINGS,
  scenes: [
    {
      id: "pick-layout",
      type: "interactive",
      title: "Table, board or roadmap?",
      prompt_md: "Pick the project layout that fits each need.",
      interactive_id: "scenario-picker",
      concept: "Project layouts",
      props: {
        eyebrow: "Which layout?",
        options: [
          { id: "table", label: "Table", desc: "A spreadsheet" },
          { id: "board", label: "Board", desc: "Kanban columns: Todo / In Progress / Done" },
          { id: "roadmap", label: "Roadmap", desc: "A timeline using date or iteration fields" },
        ],
        rounds: [
          { scenario: "Sort, filter and set the priority of 80 bugs at once.", answer: "table", why: "A table is best for sorting, filtering and editing many items." },
          { scenario: "At the daily stand-up, the team moves cards as work goes from In Progress to Done.", answer: "board", why: "A board tracks day-to-day progress through status columns." },
          { scenario: "Show leadership what ships over the **next three months**, sprint by sprint.", answer: "roadmap", why: "A roadmap lays items out on a timeline using date or iteration fields." },
        ],
      },
      hints: ["Lots of items to edit → spreadsheet. Daily status → columns. Planning over months → timeline."],
      takeaway_md: "One project can have several saved **views**: a **table** for editing many items, a **board** for daily progress, a **roadmap** for planning over time.",
      feedback: {
        correct: fb("correct", "Right layout. A project can save a view for each of these."),
        "chose:table": fb("incorrect", "A table is great for editing many items, but it doesn't show status columns or a timeline."),
        "chose:board": fb("incorrect", "A board shows status columns, which is good for daily progress, but not for bulk editing or a timeline."),
        "chose:roadmap": fb("incorrect", "A roadmap is a timeline for planning over weeks and months."),
      },
    },
    {
      id: "organise-issues",
      type: "interactive",
      title: "Label, milestone, assignee or iteration?",
      prompt_md: "Each question about an issue is answered by a different tool.",
      interactive_id: "scenario-picker",
      concept: "Organising work",
      props: {
        eyebrow: "Which tool answers it?",
        options: [
          { id: "label", label: "Label", desc: "bug, enhancement, good first issue" },
          { id: "milestone", label: "Milestone", desc: "v2.0, due 1 Dec, 60% complete" },
          { id: "assignee", label: "Assignee", desc: "@octocat" },
          { id: "iteration", label: "Iteration field", desc: "two-week sprints in a project" },
        ],
        rounds: [
          { scenario: "**What type of work** is this issue: a bug or an enhancement?", answer: "label", why: "Labels describe the type of work." },
          { scenario: "**Which release** does this issue belong to, and how close is that release to done?", answer: "milestone", why: "Milestones group issues for a release or deadline and show progress." },
          { scenario: "**Who** is working on this?", answer: "assignee", why: "Assignees show who's responsible." },
          { scenario: "Which **two-week sprint** is this planned for?", answer: "iteration", why: "An iteration field in the project plans work into sprints." },
        ],
      },
      takeaway_md: "**Labels** = type of work, **milestones** = which release or deadline, **assignees** = who, and project **fields** (like iterations) add planning data.",
      feedback: {
        correct: fb("correct", "Right tool."),
        "chose:label": fb("incorrect", "Labels say **what kind** of work it is, not when or who."),
        "chose:milestone": fb("incorrect", "Milestones group issues for a release or deadline."),
        "chose:assignee": fb("incorrect", "Assignees say **who**, not what or when."),
        "chose:iteration": fb("incorrect", "An iteration field plans sprints in a project."),
      },
    },
    {
      id: "check-automation",
      type: "check",
      title: "Quick check",
      concept: "Project automation",
      question: {
        type: "single",
        prompt: "You want an item's Status to change to **Done** automatically when its issue is closed. What do you use?",
        options: [
          { id: "a", text: "A built-in project workflow" },
          { id: "b", text: "A milestone" },
          { id: "c", text: "A saved reply" },
          { id: "d", text: "A label" },
        ],
        correct: ["a"],
        explanation: "Projects have built-in workflows such as “item closed → set Status to Done”.",
      },
      feedback: {
        "opt:a": fb("correct", "Right: turn on the built-in “item closed” workflow."),
        "opt:b": fb("incorrect", "A milestone tracks progress toward a release; it doesn't change project fields."),
        "opt:c": fb("incorrect", "Saved replies are reusable comment text."),
        "opt:d": fb("incorrect", "Labels categorise issues; they don't automate a project's Status field."),
      },
    },
  ],
};

// ─────────────────────────────────────────────────────────────── Section 9
export const practiceSecurity: SessionItem = {
  kind: "session",
  title: "Practice: least privilege and protection",
  summary: "Give each person the lowest role that works, and match GitHub's security features to the problems they solve.",
  minutes: 10,
  required: false,
  settings: SETTINGS,
  scenes: [
    {
      id: "least-privilege",
      type: "interactive",
      title: "The lowest role that works",
      prompt_md: "Give each person the **lowest** repository role that lets them do their job.",
      interactive_id: "scenario-picker",
      concept: "Repository roles",
      props: {
        eyebrow: "Pick the role",
        ranked: true,
        options: [
          { id: "read", label: "Read", desc: "View, clone, open issues, comment" },
          { id: "triage", label: "Triage", desc: "Manage issues and PRs, without write access" },
          { id: "write", label: "Write", desc: "Push code, merge PRs" },
          { id: "maintain", label: "Maintain", desc: "Manage the repo, without sensitive settings" },
          { id: "admin", label: "Admin", desc: "Everything, including security and deleting" },
        ],
        rounds: [
          { scenario: "A product manager needs to **read the code and comment on issues**.", answer: "read", why: "Read covers viewing, cloning, opening issues and commenting." },
          { scenario: "A community manager **labels, assigns and closes issues**, but never changes code.", answer: "triage", why: "Triage manages issues and PRs without write access." },
          { scenario: "A developer **pushes branches and merges pull requests**.", answer: "write", why: "Pushing and merging needs Write." },
          { scenario: "A project lead **manages the repository's settings**, but shouldn't touch security settings or delete it.", answer: "maintain", why: "Maintain manages the repo without sensitive or destructive actions." },
          { scenario: "The repository owner must be able to **change security settings and delete the repository**.", answer: "admin", why: "Only Admin can manage security settings and delete the repo." },
        ],
      },
      hints: ["Start from Read and only go up until the person can do their job.", "Can they do it without pushing code? Then it's below Write."],
      takeaway_md: "**Read → Triage → Write → Maintain → Admin.** Apply **least privilege**: the lowest role that lets someone do their job.",
      feedback: {
        correct: fb("correct", "Least privilege: exactly enough access, no more."),
        "too-much": fb("incorrect", "That role works, but it gives **more access than needed**. Extra access is extra risk if the account is compromised or someone makes a mistake.", "Try a lower role."),
        "too-little": fb("incorrect", "That role **can't** do the job described.", "Try one level higher."),
      },
    },
    {
      id: "security-features",
      type: "interactive",
      title: "Match each feature to the problem it solves",
      prompt_md: "Drag each security feature onto what it does.",
      interactive_id: "match-zones",
      concept: "Security features",
      props: {
        eyebrow: "Which feature does this?",
        zones: [
          { id: "alerts", label: "Warns that a dependency has a known vulnerability" },
          { id: "updates", label: "Opens a pull request upgrading a vulnerable dependency" },
          { id: "secrets", label: "Finds secrets that were already committed" },
          { id: "pushprot", label: "Blocks a push that contains a secret, before it reaches GitHub" },
          { id: "codescan", label: "Finds vulnerabilities in your own code (for example, with CodeQL)" },
          { id: "branchprot", label: "Requires reviews and passing checks before merging into main" },
        ],
        items: [
          { id: "pushprot", label: "Push protection", zone: "pushprot" },
          { id: "codescan", label: "Code scanning", zone: "codescan" },
          { id: "alerts", label: "Dependabot alerts", zone: "alerts" },
          { id: "branchprot", label: "Branch protection rule", zone: "branchprot" },
          { id: "secrets", label: "Secret scanning", zone: "secrets" },
          { id: "updates", label: "Dependabot security updates", zone: "updates" },
        ],
      },
      hints: ["Dependabot is about **dependencies**; code scanning is about **your own** code.", "Secret scanning finds secrets **after** they're committed; push protection stops them **before**."],
      takeaway_md: "**Dependabot** handles vulnerable dependencies (alerts, then fix PRs). **Secret scanning** finds committed secrets; **push protection** blocks them before the push. **Code scanning** checks your own code. **Branch protection** guards how changes reach main.",
      feedback: {
        correct: fb("correct", "All matched. If a secret does leak, rotate it first, then clean up."),
        incomplete: fb("neutral", "Everything you've placed is right. Place the rest."),
        "wrong:pushprot": fb("incorrect", "Push protection acts **before** the secret reaches GitHub: it blocks the push."),
        "wrong:secrets": fb("incorrect", "Secret scanning looks at what's **already** committed and alerts you."),
        "wrong:alerts": fb("incorrect", "Dependabot **alerts** only warn you; a different Dependabot feature opens the fix PR."),
        "wrong:updates": fb("incorrect", "Dependabot **security updates** open the PR that upgrades the vulnerable dependency."),
        "wrong:codescan": fb("incorrect", "Code scanning analyses **your own** code, not your dependencies."),
        "wrong:branchprot": fb("incorrect", "A branch protection rule controls how changes reach a branch: required reviews, checks and no force pushes."),
      },
    },
    {
      id: "check-emu",
      type: "check",
      title: "Quick check",
      concept: "Enterprise accounts",
      question: {
        type: "single",
        prompt: "A company needs its **identity provider** to create, control and remove everyone's GitHub accounts. What does it need?",
        options: [
          { id: "a", text: "Enterprise Managed Users" },
          { id: "b", text: "Outside collaborators" },
          { id: "c", text: "Teams" },
          { id: "d", text: "Required two-factor authentication" },
        ],
        correct: ["a"],
        explanation: "With Enterprise Managed Users, the identity provider creates and controls the accounts.",
      },
      feedback: {
        "opt:a": fb("correct", "Right. With EMUs, accounts come from the identity provider and are removed when someone leaves."),
        "opt:b": fb("incorrect", "Outside collaborators are people who **aren't** organization members, such as contractors with access to specific repos."),
        "opt:c": fb("incorrect", "Teams group members to manage access, but they don't create or control the accounts."),
        "opt:d": fb("incorrect", "Requiring 2FA secures accounts but doesn't let an identity provider own them."),
      },
    },
  ],
};
