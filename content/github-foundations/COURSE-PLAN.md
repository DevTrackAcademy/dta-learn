# GitHub Foundations: Course Plan

**Slug:** `github-foundations` · **Level:** beginner · **Est. time:** ~7 hours · **Price:** ₹499 (change in `course.ts`)
**Aligned to:** GH-900 GitHub Foundations exam, skills outline updated January 2026 (7 domains, 700/1000 to pass).
**Writing style:** plain, simple and easy to read. Articles and labs contain no story or characters; the videos set their own presentation style.

## At a glance

| | Count | Notes |
| --- | --- | --- |
| Sections | **11** | 1 introduction + 7 exam domains (domain 1 spans 3 sections) + exam prep |
| Articles | **21** | In `content/github-foundations/articles/` |
| Videos | **12** | Embedded at the top of an article as a `video` block (the platform has no separate video item type) |
| Labs | **8** | 7 terminal labs (required) + 1 web lab (bonus, `required: false`) |
| Quizzes | **11** | 10 section quizzes (4–7 questions) + a 30-question mock exam. 85 questions total |
| Interactive sessions | **8** | One optional hands-on practice per section 2–9, just before the quiz (`sessions.ts`) |

**Verification:** quizzes are server-verified; labs are client-verified. The certificate requires all 7 terminal labs, all quizzes and all articles.

## Outline (in order)

Legend: 🎬 video · 📄 article · 🧪 lab · ❓ quiz · ⭐ free preview. A video always plays at the top of the article listed directly after it.

### Section 1: Course Introduction (domain 1)

1. 🎬 V1: Course Overview and the GH-900 Exam
2. 📄⭐ Welcome to the course (`01-welcome.md`)
3. 🎬 V2: Git vs GitHub
4. 📄⭐ Git vs GitHub (`02-git-vs-github.md`)
5. ❓ Quiz: Git or GitHub? (4 Q)

### Section 2: Git Fundamentals: Commits and Undo (domain 1)

1. 🎬 V3: The Three Areas of Git
2. 📄 How Git works: the three areas (`03-how-git-thinks.md`)
3. 🧪 Lab: Your first commit (`gh-found-first-commit`)
4. 📄 Undoing changes and .gitignore (`04-undo-buffet.md`)
5. 🧪 Lab: Undo changes (`gh-found-time-travel`)
6. ❓ Quiz: Commits and undo (5 Q)

### Section 3: Branching and Merging (domain 1)

1. 🎬 V4: Branches, Merging and Tags
2. 📄 Branches, merging and tags (`05-branches.md`)
3. 🧪 Lab: Branch, merge and tag (`gh-found-branches`)
4. 📄 Resolving merge conflicts (`06-merge-conflicts.md`)
5. 🧪 Lab: Resolve a merge conflict (`gh-found-merge-conflicts`)
6. ❓ Quiz: Branches and conflicts (5 Q)

### Section 4: GitHub Basics: Accounts, Remotes and the GitHub Flow (domain 1)

1. 🎬 V5: GitHub Accounts, the GitHub Flow and the Interface
2. 📄 GitHub accounts and the GitHub Flow (`07-hello-github.md`)
3. 📄 Remotes and forks: clone, fetch, pull, push (`08-remotes-and-forks.md`)
4. 🧪 Lab: Clone, push and pull (`gh-found-remotes`)
5. ❓ Quiz: GitHub and remotes (5 Q)

### Section 5: Working with Repositories (domain 2)

1. 🎬 V6: Key Repository Files, Templates and Insights
2. 📄 Key repository files, templates and insights (`09-repo-anatomy.md`)
3. 📄 GitHub Flavored Markdown (`10-markdown.md`)
4. 🧪 Lab: Set up repository files (`gh-found-repo-hygiene`)
5. ❓ Quiz: Repositories and Markdown (6 Q)

### Section 6: Collaborating on GitHub (domain 3)

1. 📄 Issues, discussions and notifications (`11-issues-discussions-notifications.md`)
2. 🎬 V7: Pull Requests: From Branch to Merge
3. 📄 Pull requests and code review (`12-pull-requests.md`)
4. 📄 Gists, wikis and GitHub Pages (`13-gists-wikis-pages.md`)
5. 🧪 Bonus lab: Build a GitHub Pages portfolio (`gh-found-pages-portfolio`, optional)
6. ❓ Quiz: Collaboration (7 Q)

### Section 7: Modern Development: Actions, Copilot and Codespaces (domain 4)

1. 🎬 V8: GitHub Actions: Your First Workflow
2. 📄 GitHub Actions (`14-github-actions.md`)
3. 📄 GitHub Copilot (`15-copilot.md`)
4. 🎬 V9: Codespaces vs github.dev
5. 📄 Codespaces vs github.dev (and dev containers) (`16-codespaces-githubdev.md`)
6. ❓ Quiz: Modern development (6 Q)

### Section 8: Project Management with GitHub (domain 5)

1. 🎬 V10: Building a GitHub Project
2. 📄 GitHub Projects (`17-github-projects.md`)
3. ❓ Quiz: Projects (5 Q)

### Section 9: Security, Privacy and Administration (domain 6)

1. 📄 Account security and access roles (`18-accounts-and-access.md`)
2. 🎬 V11: Branch Protection and Security Features
3. 📄 Protecting your code (`19-protecting-code.md`)
4. ❓ Quiz: Security and administration (7 Q)

### Section 10: The GitHub Community (domain 7)

1. 📄 Open source and the GitHub community (`20-open-source-community.md`)
2. ❓ Quiz: Community (5 Q)

### Section 11: Exam Prep and Capstone (all domains)

1. 🎬 V12: Booking and Taking the GH-900 Exam
2. 📄 Exam preparation guide (`21-exam-survival.md`)
3. 🧪 Capstone: Fix a bug with the GitHub Flow (`gh-found-capstone-github-flow`)
4. ❓ Mock exam: GitHub Foundations (30 Q, pass mark 75%)

## Interactive practice sessions

Optional (`required: false`), so they don't change completion or the certificate rule. Each sits just before its section quiz. Content lives in [`sessions.ts`](sessions.ts); the animations are in `content/interactives/`. Deploy to an existing database with `npm run seed -- --sync-sessions` (adds or updates only these items; never use `--force` on a live course).

| Section | Session | Scenes (animation) |
| --- | --- | --- |
| 2 | Practice: stage, commit and undo | Commit only the fix (`staging-sorter`) · Pick the right undo (`undo-picker`) · check: `git diff --staged` |
| 3 | Practice: merges and conflicts | Fast-forward or merge commit? (`ff-or-merge`) · Resolve the conflict (`conflict-resolver`) · check: different lines merge cleanly |
| 4 | Practice: in sync with GitHub | Fetch, pull or push? (`remote-sync`) · GitHub Flow order (`flow-order`) · Clone, fork or template? (`scenario-picker`) |
| 5 | Practice: what goes where in a repository | Match files to jobs (`match-zones`) · CODEOWNERS last match wins (`scenario-picker`) · check: no LICENSE |
| 6 | Practice: pull requests | Merge, squash or rebase? (`merge-methods`) · Does the issue close? (`scenario-picker`) · check: review types |
| 7 | Practice: Actions and dev environments | Build a CI workflow (`match-zones`, code mode) · github.dev / Codespaces / dev container / dotfiles (`scenario-picker`) · check: jobs run in parallel |
| 8 | Practice: plan with GitHub Projects | Table, board or roadmap? · Label, milestone, assignee or iteration? (`scenario-picker`) · check: built-in workflows |
| 9 | Practice: least privilege and protection | Lowest role that works (`scenario-picker`, ranked) · Match security features (`match-zones`) · check: Enterprise Managed Users |

`scenario-picker` and `match-zones` are reusable: the whole scenario is in the scene's `props`, so new practice scenes need no new code.

## Labs

| Lab slug | Type | Steps (graded) | What the learner does |
| --- | --- | --- | --- |
| `gh-found-first-commit` | terminal | 6 (5) | alias, `git init`, README, first commit, rename master→main (`~/my-project`) |
| `gh-found-time-travel` | terminal | 5 (4) | discard edits, amend a message, revert a commit, `.gitignore` (`~/undo-practice`) |
| `gh-found-branches` | terminal | 6 (5) | branch, commit on it, fast-forward merge, tag v1.0, delete branch (`~/website`) |
| `gh-found-merge-conflicts` | terminal | 4 (2) | trigger and resolve a conflict, finish the merge commit (`~/settings-app`) |
| `gh-found-remotes` | terminal | 5 (4) | clone a local bare "remote", push `-u`, pull a teammate's commit, merge and push (`~/team-project`) |
| `gh-found-repo-hygiene` | terminal | 7 (6) | GFM README, LICENSE, CONTRIBUTING/SECURITY, issue + PR templates, CODEOWNERS, Actions workflow (`~/my-repo`) |
| `gh-found-pages-portfolio` | web (bonus) | 4 (4) | heading section, CSS, two-page site with nav, dark-mode toggle |
| `gh-found-capstone-github-flow` | terminal | 7 (6) | full GitHub Flow: clone, branch, fix, `fixes #7`, push, `--no-ff` merge, delete branches (`~/calculator`) |

All terminal labs target `webvm-debian` (Debian buster, older Git): they avoid `git switch`, `git restore` and `git init -b`, and set commit identities in `init` with environment variables because the shell rc's identity is applied after `init`. Run `npm run labs:ci` before publishing, and open the web lab in the real preview, because Lab CI only checks its file checks.

## Videos: concepts to cover

Each video's title is already in its article's `::video[Title]()` line. When a video is uploaded, paste its URL inside the `()` and re-seed. Until then, learners see a "🎬 Video coming soon" placeholder. The presentation style is up to you; the lists below are the concepts each video must cover so it matches the article and quiz.

### V1. Course Overview and the GH-900 Exam
**Article:** `01-welcome.md` (Section 1)

- What version control is and why it's needed
- What the learner will be able to do by the end of the course
- The GH-900 exam: seven domains and their weights, 700/1000 to pass, January 2026 update
- The exam is for everyone who uses GitHub, not only developers
- How the course works: articles → labs (browser terminal, no installs) → quizzes
- Recommendation to create a free GitHub account and enable 2FA

### V2. Git vs GitHub
**Article:** `02-git-vs-github.md` (Section 1)

- Version control: what, who, when, why; going back to earlier versions
- Git: a distributed version control system that runs locally and works offline
- "Distributed": every clone has the full history
- GitHub: a cloud platform that hosts Git repos and adds collaboration features
- Features that exist only on GitHub: pull requests, issues, Actions, Projects
- Core vocabulary: repository, commit, branch, merge, clone, remote/origin, push, pull
- Ways to use GitHub: website, GitHub Desktop, GitHub Mobile, GitHub CLI

### V3. The Three Areas of Git
**Article:** `03-how-git-thinks.md` (Section 2)

- Commits are snapshots, with parent, author, timestamp, message and hash
- The three areas: working directory → staging area → repository
- Why the staging area exists (committing only some changes)
- Demo: `git config`, `git init` (and the `.git` folder), `git status`, `git add`, `git commit`, `git log --oneline`, `git diff`
- File states: untracked, modified, staged, unmodified
- Good vs bad commit messages
- `master` vs `main`, and `git branch -m main`

### V4. Branches, Merging and Tags
**Article:** `05-branches.md` (Section 3)

- A branch is a lightweight pointer to a commit
- HEAD: which branch you're on
- Demo: `git branch`, `git checkout -b`, committing on a branch, switching branches (files appear/disappear)
- `git switch` and `git restore` as newer alternatives
- Merging into the current branch
- Fast-forward merge vs three-way merge (merge commit with two parents)
- `--no-ff`, and that GitHub's default merge button creates a merge commit
- `git log --oneline --graph --all`
- Tags (`git tag v1.0`), and that GitHub Releases are built on tags
- Branch naming conventions (`feature/`, `fix/`, `docs/`)

### V5. GitHub Accounts, the GitHub Flow and the Interface
**Article:** `07-hello-github.md` (Section 4)

- Account types: personal, organization, enterprise, and their plans
- You join an organization with your personal account (EMU is the exception)
- The GitHub Flow, in order: branch → commit → open PR → review → merge → delete branch
- The GitHub Flow done end to end on a real repo, including the "Compare & pull request" banner
- github.com tour: dashboard, repository tabs, Ctrl+K command palette, `?` shortcuts, `.` for github.dev
- Creating a repository: owner, name, visibility (public/private/internal), README, .gitignore, license, template
- GitHub Desktop (local Git with a graphical interface) vs GitHub Mobile (notifications, triage, PR review and merge)

### V6. Key Repository Files, Templates and Insights
**Article:** `09-repo-anatomy.md` (Section 5)

- Community health files and where each lives: README, LICENSE (no license = all rights reserved), CONTRIBUTING, CODE_OF_CONDUCT, SECURITY, SUPPORT
- `.github/` contents: ISSUE_TEMPLATE, pull_request_template.md, workflows/, FUNDING.yml
- Organization-wide defaults from a `.github` repository
- Insights → Community standards checklist
- CODEOWNERS: syntax, auto-requested reviewers, last matching pattern wins
- Template repository vs fork (fresh history vs linked copy)
- Default branch and why it matters
- Adding and editing files in the browser
- Insights: Pulse, Contributors, Traffic, Commits/Code frequency, Dependency graph, Network/Forks, Stars
- Feature preview

### V7. Pull Requests: From Branch to Merge
**Article:** `12-pull-requests.md` (Section 6)

- Parts of a PR: base ← compare, Conversation, Commits, Checks, Files changed, sidebar
- Draft pull requests and "Ready for review"
- Linking issues: closing keywords (`Fixes #12`) and the Development sidebar
- Closing keywords only work when merging into the default branch
- Code review: line comments, Comment / Approve / Request changes
- Suggested changes and "Commit suggestion", Viewed checkboxes, re-requesting review
- CODEOWNERS auto-requesting reviewers
- Merge methods: merge commit vs squash and merge vs rebase and merge (show the resulting history)
- Auto-merge and merge queue
- Deleting the branch after merging; linked issue closing automatically
- Tips for good PRs (small, explain why, link the issue)

### V8. GitHub Actions: Your First Workflow
**Article:** `14-github-actions.md` (Section 7)

- What Actions is used for: CI, CD, automation
- Terms: workflow, event, job, step, action, runner (GitHub-hosted vs self-hosted)
- Jobs run in parallel by default; `needs:` makes them sequential
- Writing `.github/workflows/ci.yml` line by line: `on`, `jobs`, `runs-on`, `steps`, `uses`, `run`
- Workflows only run from `.github/workflows/`
- Watching a run in the Actions tab; ✅/❌ checks on a PR (show a failing and a passing run)
- `workflow_dispatch` for manual runs
- Secrets: adding one in settings, using `${{ secrets.NAME }}`, masking in logs
- GitHub Marketplace for actions; starter workflows
- Requiring checks with branch protection
- Cost: free for public repos, minutes for private repos, self-hosted runners

### V9. Codespaces vs github.dev
**Article:** `16-codespaces-githubdev.md` (Section 7)

- github.dev: press `.`, lightweight VS Code in the browser, edit and commit, no terminal, can't run code
- Codespaces: cloud VM, terminal, run/build/test/debug, port forwarding
- Codespaces lifecycle and billing: compute + storage, free allowance, auto-stop, retention, prebuilds
- Comparison: when to use which (exam scenarios)
- Dev containers: `.devcontainer/devcontainer.json` (image, features, forwardPorts, postCreateCommand, extensions), rebuilding a container
- Dotfiles for personal settings

### V10. Building a GitHub Project
**Article:** `17-github-projects.md` (Section 8)

- What a Project is and how it connects to issues and PRs; user vs organization projects; multiple repos
- Item types: issues, PRs, draft issues (and converting a draft to an issue)
- Layouts: table, board, roadmap; saved views with filters, grouping and sorting
- Custom fields: single select, number, date, text, iteration
- Labels, milestones (due date, progress) and assignees on issues
- Built-in workflows: item closed → Done, auto-add by filter, auto-archive
- Project insights: burn-up chart, charts by assignee or priority
- Saved replies
- Projects (classic) is retired

### V11. Branch Protection and Security Features
**Article:** `19-protecting-code.md` (Section 9)

- Repository visibility: public, private, internal; changing visibility exposes history
- Branch protection rules: require PR, approvals, Code Owners review, stale approvals, status checks, conversation resolution, signed commits, linear history, block force pushes and deletions
- Demo: a direct push to `main` being rejected
- Rulesets: layered, repo or org level, branches and tags, evaluate mode, bypass lists
- Dependency graph, Dependabot alerts, security updates, version updates (`dependabot.yml`)
- Secret scanning and push protection (demo with a dummy test token)
- Code scanning with CodeQL
- Security advisories and SECURITY.md
- Which features are free for public repos vs paid for private repos
- What to do when a secret leaks: revoke and rotate first
- Privacy: noreply email, private contributions, audit logs

### V12. Booking and Taking the GH-900 Exam
**Article:** `21-exam-survival.md` (Section 11)

- Where to find and book the exam on Microsoft Learn; online vs test centre
- Checking current price, length and policies on the official page (don't state them in the video, they change)
- Official study guide and skills outline; practice assessment if available
- Commonly confused topics: fetch vs pull, revert vs reset, star vs watch, fork vs clone vs template, issue vs discussion, gist vs wiki vs Pages, github.dev vs Codespaces, triage vs write, secret gist ≠ private, closing keywords and the default branch, internal visibility, EMU, Copilot plans
- Exam technique: read the last line first, keywords, eliminate options, multiple select counts, flag and return
- Final-week study plan
- Online proctoring checklist
- Next steps: capstone lab and mock exam

## How to import

**Content as code (recommended):**

1. Copy `labs/gh-found-*` into your repo's `labs/` folder and `content/github-foundations/` into `content/`.
2. `npm run labs:ci`.
3. In `content/courses.ts`: `import { githubFoundations } from "./github-foundations/course";` and add it to the `courses` array.
4. Check the three assumptions at the top of `course.ts` against your `SeedCourse` type (0-based `correct` indexes; `summary`/`required`; quiz option names).
5. `npm run seed`, then open `/courses/github-foundations` and test as a learner.
6. When videos are ready, paste each URL into its `::video[Title](URL)` line and re-seed (or edit the article in Studio).

**Studio (by hand):** each article `.md` maps to blocks: plain Markdown → Markdown block, each `:::tone Title … :::` → a Callout block, each `::video[…]()` → a Video block. Paste each `lab.yaml` into Studio → Labs → Create new.

**Before publishing:** upload a cover image, open the web lab and run its DOM checks in the real preview, and complete the course end to end to confirm the certificate issues.
