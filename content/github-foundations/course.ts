// GitHub Foundations: course seed for DevTrackAcademy Learn.
//
// Registered in content/courses.ts. Articles are Markdown files in ./articles (see load-article.ts for the ::: callout
// and ::video directives). Labs are in labs/gh-found-* and are referenced by slug.
// See COURSE-PLAN.md for the outline and the concepts each video must cover.
// Optional interactive practice sessions (one per section, before the quiz) are in ./sessions.ts.

import type { SeedCourse } from "../courses";
import { article } from "./load-article";
import {
  practiceCommitsUndo,
  practiceMerges,
  practiceModernDev,
  practiceProjects,
  practicePullRequests,
  practiceRemotes,
  practiceRepoFiles,
  practiceSecurity,
} from "./sessions";

export const githubFoundations: SeedCourse = {
  slug: "github-foundations",
  title: "GitHub Foundations",
  subtitle: "Learn Git and GitHub from the beginning and prepare for the GH-900 exam.",
  description: `Git and GitHub from zero to certification-ready, with hands-on labs in a real terminal.

**What you'll do**

- Commit, branch, merge, resolve conflicts and undo mistakes with Git in a real Linux terminal
- Clone, push, pull and run the full **GitHub Flow** end to end, from issue to merged pull request
- Set up a healthy repository: README, LICENSE, community health files, templates, CODEOWNERS and a GitHub Actions workflow
- Understand issues, discussions, Projects, Actions, Copilot, Codespaces, security features and permissions
- Practise with exam-style quizzes and a full mock exam aligned to the **January 2026 GH-900 blueprint**

**Prerequisites:** none. No previous Git or programming experience is needed.`,
  level: "beginner",
  tags: ["git", "github", "certification", "gh-900", "devops", "version-control"],
  skills: [
    "Git",
    "GitHub",
    "Branching and merging",
    "Pull requests and code review",
    "GitHub Actions",
    "GitHub Projects",
    "Repository security",
    "Open source collaboration",
  ],
  hours: 7,
  isFree: false,
  pricePaise: 49900,
  sections: [
    // ───────────────────────────────── 1
    {
      title: "Course Introduction",
      description: "What the course covers, how the exam works, and the difference between Git and GitHub.",
      items: [
        { kind: "article", title: "Welcome to the course", summary: "How the course and the GH-900 exam work.", preview: true, minutes: 5, blocks: article("01-welcome.md") },
        { kind: "article", title: "Git vs GitHub", summary: "Version control, Git, GitHub, and the core vocabulary.", preview: true, minutes: 7, blocks: article("02-git-vs-github.md") },
        {
          kind: "quiz", title: "Quiz: Git or GitHub?", minutes: 5, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "Which statement best describes **Git**?", options: ["A cloud platform for hosting repositories", "A distributed version control system that runs on your computer", "A code editor made by GitHub", "A programming language"], correct: [1], explanation: "Git is the version control tool. GitHub is the platform that hosts Git repositories." },
            { type: "single", prompt: "Pull requests are a feature of…", options: ["Git", "GitHub"], correct: [1], explanation: "Pull requests are a GitHub collaboration feature built on top of Git branches. Plain Git has no pull requests." },
            { type: "single", prompt: "What does **distributed** mean in \"distributed version control\"?", options: ["The code is split across many servers", "Every clone contains the full history of the repository", "Only one person can edit at a time", "Files are compressed"], correct: [1], explanation: "Every clone is a complete copy, history included, so there's no single point of failure." },
            { type: "multiple", prompt: "Which of these are ways to work with GitHub **without** the Git command line? (Choose two.)", options: ["GitHub Desktop", "GitHub Mobile", "`git push --force`", "The `.git` folder"], correct: [0, 1], explanation: "GitHub Desktop is a GUI for Git work; GitHub Mobile handles notifications, issues and PR reviews on the go." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 2
    {
      title: "Git Fundamentals: Commits and Undo",
      description: "How Git stores your work, making commits, and undoing changes safely.",
      items: [
        { kind: "article", title: "How Git works: the three areas", summary: "Working directory, staging area, repository and the first commands.", minutes: 7, blocks: article("03-how-git-thinks.md") },
        { kind: "lab", title: "Lab: Your first commit", summary: "Configure Git, create a repo and commit.", lab: "gh-found-first-commit", minutes: 15 },
        { kind: "article", title: "Undoing changes and .gitignore", summary: "restore, amend, reset, revert, and when each is safe.", minutes: 7, blocks: article("04-undo-buffet.md") },
        { kind: "lab", title: "Lab: Undo changes", summary: "Discard edits, amend a commit, revert a commit and add a .gitignore.", lab: "gh-found-time-travel", minutes: 20 },
        practiceCommitsUndo,
        {
          kind: "quiz", title: "Quiz: Commits and undo", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "Which command moves changes from the working directory into the **staging area**?", options: ["`git commit`", "`git add`", "`git push`", "`git init`"], correct: [1], explanation: "`git add` stages changes. `git commit` records what's staged." },
            { type: "single", prompt: "A bad commit was pushed and teammates already pulled it. What's the safest way to undo it?", options: ["`git reset --hard HEAD~1` then force-push", "`git commit --amend`", "`git revert <hash>`", "Delete the `.git` folder"], correct: [2], explanation: "`git revert` adds a new commit that undoes the old one, without rewriting shared history." },
            { type: "single", prompt: "You added `secrets.env` to `.gitignore`, but it was committed last week. What happens?", options: ["Git removes it from all history", "Git keeps tracking it; .gitignore only affects untracked files", "GitHub deletes the file automatically", "The next commit fails"], correct: [1], explanation: ".gitignore only stops untracked files from being added. A committed secret should be treated as leaked and rotated." },
            { type: "code_output", prompt: "A brand-new repo has one commit. You run these commands. What does the last one print?", code: "echo hi > a.txt\ngit add a.txt\ngit commit -q -m \"Add a\"\ngit rev-list --count HEAD", codeLanguage: "bash", accepted: ["2"], explanation: "The repo had one commit and you made a second, so HEAD has 2 commits." },
            { type: "text", prompt: "Which `git commit` flag rewrites the **most recent** commit (for example, to fix its message)? Answer with the flag, like `--example`.", accepted: ["--amend", "amend"], explanation: "`git commit --amend` replaces the last commit. Only do it before pushing." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 3
    {
      title: "Branching and Merging",
      description: "Branches, fast-forwards, merge commits, tags and merge conflicts.",
      items: [
        { kind: "article", title: "Branches, merging and tags", summary: "Branches, HEAD, merging and tags.", minutes: 7, blocks: article("05-branches.md") },
        { kind: "lab", title: "Lab: Branch, merge and tag", summary: "Create a branch, merge it, tag a release and clean up.", lab: "gh-found-branches", minutes: 20 },
        { kind: "article", title: "Resolving merge conflicts", summary: "Read the markers, resolve, commit or abort.", minutes: 6, blocks: article("06-merge-conflicts.md") },
        { kind: "lab", title: "Lab: Resolve a merge conflict", summary: "Trigger a conflict, resolve it and finish the merge.", lab: "gh-found-merge-conflicts", minutes: 15 },
        practiceMerges,
        {
          kind: "quiz", title: "Quiz: Branches and conflicts", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "What is a Git branch, technically?", options: ["A full copy of every file", "A lightweight movable pointer to a commit", "A separate repository", "A zip file of changes"], correct: [1], explanation: "Branches are cheap pointers to commits, which is why you should create them freely." },
            { type: "single", prompt: "You're on `main` and run `git merge feature`. `main` has no new commits since `feature` was created. What happens?", options: ["A merge conflict", "A fast-forward: main simply moves forward", "A merge commit with two parents is always created", "Git refuses to merge"], correct: [1], explanation: "If the target hasn't diverged, Git fast-forwards. Use `--no-ff` to force a merge commit." },
            { type: "single", prompt: "When does a merge conflict happen?", options: ["Whenever two branches change the same file", "When two branches change the same lines of the same file", "Whenever you merge into main", "When a branch has more than 10 commits"], correct: [1], explanation: "Changes to different lines merge automatically. Conflicts need overlapping edits." },
            { type: "single", prompt: "In a conflicted file, the text between `<<<<<<< HEAD` and `=======` is…", options: ["The incoming branch's version", "The version from the branch you're currently on", "The common ancestor", "Git's suggested fix"], correct: [1], explanation: "HEAD is your current branch. The incoming branch's version is between ======= and >>>>>>>." },
            { type: "text", prompt: "Mid-conflict, you want to cancel the merge and go back to how things were. Which command? (Full command.)", accepted: ["git merge --abort"], explanation: "`git merge --abort` restores the pre-merge state." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 4
    {
      title: "GitHub Basics: Accounts, Remotes and the GitHub Flow",
      description: "Account types, the GitHub Flow, Desktop and Mobile, remotes and forks.",
      items: [
        { kind: "article", title: "GitHub accounts and the GitHub Flow", summary: "Personal, organization and enterprise accounts; GitHub Desktop and Mobile.", minutes: 7, blocks: article("07-hello-github.md") },
        { kind: "article", title: "Remotes and forks: clone, fetch, pull, push", summary: "Connecting to GitHub, and contributing to other people's repos.", minutes: 7, blocks: article("08-remotes-and-forks.md") },
        { kind: "lab", title: "Lab: Clone, push and pull", summary: "Clone, push, pull and merge using a local remote.", lab: "gh-found-remotes", minutes: 20 },
        practiceRemotes,
        {
          kind: "quiz", title: "Quiz: GitHub and remotes", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "What is the **first** step of the GitHub Flow?", options: ["Open a pull request", "Create a branch from main", "Deploy to production", "Fork the repository"], correct: [1], explanation: "Branch → commit → open PR → review → merge → delete branch." },
            { type: "single", prompt: "Which command downloads new commits from the remote **without** changing your working files or current branch?", options: ["`git pull`", "`git fetch`", "`git push`", "`git merge`"], correct: [1], explanation: "`git fetch` updates origin/* tracking branches only. `git pull` is fetch + merge." },
            { type: "single", prompt: "You want to contribute to an open-source project where you have no write access. What do you do first on GitHub?", options: ["Clone it and push directly", "Fork it", "Star it", "Ask to be made an owner"], correct: [1], explanation: "Fork, push to your fork, then open a pull request to the upstream repository." },
            { type: "single", prompt: "A teammate wants to review and merge pull requests and triage notifications while commuting. What should they use?", options: ["GitHub Desktop", "GitHub Mobile", "github.dev", "A self-hosted runner"], correct: [1], explanation: "GitHub Mobile is built for notifications, issues and PR reviews on the go." },
            { type: "single", prompt: "Your company has a GitHub organization. How do you usually get access?", options: ["Create a second GitHub account for work", "Get invited to the organization with your personal account", "Fork the organization", "Buy GitHub Pro"], correct: [1], explanation: "People join organizations with their personal accounts (except with Enterprise Managed Users)." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 5
    {
      title: "Working with Repositories",
      description: "Key repository files, templates, insights and GitHub Flavored Markdown.",
      items: [
        { kind: "article", title: "Key repository files, templates and insights", summary: "README, LICENSE, CONTRIBUTING, CODEOWNERS, SECURITY, templates and insights.", minutes: 8, blocks: article("09-repo-anatomy.md") },
        { kind: "article", title: "GitHub Flavored Markdown", summary: "Markdown basics and GitHub's extra features.", minutes: 6, blocks: article("10-markdown.md") },
        { kind: "lab", title: "Lab: Set up repository files", summary: "Community health files, templates, CODEOWNERS and a workflow.", lab: "gh-found-repo-hygiene", minutes: 25 },
        practiceRepoFiles,
        {
          kind: "quiz", title: "Quiz: Repositories and Markdown", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "A public repository has **no LICENSE** file. What can others legally do with the code?", options: ["Anything, it's public", "Only use it commercially", "View and fork it on GitHub, but not reuse it: all rights are reserved by default", "Nothing, they can't even view it"], correct: [2], explanation: "Without a license, default copyright applies. GitHub's terms allow viewing and forking on GitHub, but not reuse." },
            { type: "single", prompt: "Which file automatically requests reviews from specific people when certain paths change?", options: ["CONTRIBUTING.md", "CODEOWNERS", "SECURITY.md", "README.md"], correct: [1], explanation: "CODEOWNERS maps path patterns to owners, who are requested as reviewers on PRs touching those paths." },
            { type: "single", prompt: "Which file tells people how to report a vulnerability **privately**?", options: ["SECURITY.md", "SUPPORT.md", "CODE_OF_CONDUCT.md", ".gitignore"], correct: [0], explanation: "SECURITY.md is the security policy file." },
            { type: "single", prompt: "What's the difference between creating a repo from a **template** and **forking**?", options: ["No difference", "A template copy starts with fresh history and no link to the original; a fork keeps history and stays linked", "Forks can't be public", "Templates include issues and PRs"], correct: [1], explanation: "Templates are for starting new projects; forks are for contributing back." },
            { type: "single", prompt: "Which Markdown creates a GitHub task list item?", options: ["`* (todo) Write tests`", "`- [ ] Write tests`", "`[[Write tests]]`", "`TODO: Write tests`"], correct: [1], explanation: "`- [ ]` for unchecked and `- [x]` for checked." },
            { type: "multiple", prompt: "Where can CODEOWNERS live so GitHub uses it? (Choose three.)", options: ["The `.github/` folder", "The repository root", "The `docs/` folder", "A gist"], correct: [0, 1, 2], explanation: "GitHub looks in .github/, the root, then docs/." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 6
    {
      title: "Collaborating on GitHub",
      description: "Issues, discussions, notifications, pull requests, gists, wikis and Pages.",
      items: [
        { kind: "article", title: "Issues, discussions and notifications", summary: "Tracking work, discussing ideas, and managing notifications.", minutes: 8, blocks: article("11-issues-discussions-notifications.md") },
        { kind: "article", title: "Pull requests and code review", summary: "Drafts, linking issues, reviews and merge methods.", minutes: 8, blocks: article("12-pull-requests.md") },
        { kind: "article", title: "Gists, wikis and GitHub Pages", summary: "Three ways to share and document things.", minutes: 5, blocks: article("13-gists-wikis-pages.md") },
        { kind: "lab", title: "Bonus lab: Build a GitHub Pages portfolio", summary: "Optional: a two-page static site with a dark-mode toggle.", lab: "gh-found-pages-portfolio", minutes: 25, required: false },
        practicePullRequests,
        {
          kind: "quiz", title: "Quiz: Collaboration", minutes: 7, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "A PR description says `Fixes #12`. The PR is merged into `develop`, which is **not** the default branch. What happens to issue #12?", options: ["It closes", "It stays open: closing keywords only work for the default branch", "It's deleted", "It's converted to a discussion"], correct: [1], explanation: "Closing keywords take effect when the PR merges into the default branch." },
            { type: "single", prompt: "Which merge method turns all of a PR's commits into **one** commit on main?", options: ["Create a merge commit", "Squash and merge", "Rebase and merge", "Fast-forward"], correct: [1], explanation: "Squash and merge combines the branch's commits into a single commit." },
            { type: "single", prompt: "A user has an open-ended question about the project's roadmap. Where should it go?", options: ["An issue", "A discussion", "A gist", "A commit message"], correct: [1], explanation: "Discussions are for questions, ideas and conversations that aren't actionable work items." },
            { type: "single", prompt: "Your work is unfinished but you want feedback and CI results without asking for a formal review. What do you open?", options: ["A draft pull request", "A gist", "A wiki page", "A release"], correct: [0], explanation: "Draft PRs signal work in progress and can't be merged until marked ready for review." },
            { type: "single", prompt: "You **starred** a repository. Will you get notifications about its new issues?", options: ["Yes", "No: starring is a bookmark; watching controls notifications"], correct: [1], explanation: "Stars ≠ watching." },
            { type: "single", prompt: "Which is true about **secret** gists?", options: ["Only you can see them", "They're unlisted: anyone with the URL can view them", "They're encrypted", "They can't be cloned"], correct: [1], explanation: "Secret gists are hidden from search, not access-controlled." },
            { type: "single", prompt: "You want to publish a static documentation website for your project at `username.github.io/project`. Which feature?", options: ["Wiki", "Gist", "GitHub Pages", "Discussions"], correct: [2], explanation: "GitHub Pages hosts static websites from a repository." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 7
    {
      title: "Modern Development: Actions, Copilot and Codespaces",
      description: "Automation, AI-assisted coding, and cloud development environments.",
      items: [
        { kind: "article", title: "GitHub Actions", summary: "Workflows, events, jobs, steps, actions and runners.", minutes: 8, blocks: article("14-github-actions.md") },
        { kind: "article", title: "GitHub Copilot", summary: "Features, agent mode, coding agent, multi-model and plans.", minutes: 7, blocks: article("15-copilot.md") },
        { kind: "article", title: "Codespaces vs github.dev (and dev containers)", summary: "When to edit, when to develop, and how to define the environment.", minutes: 7, blocks: article("16-codespaces-githubdev.md") },
        practiceModernDev,
        {
          kind: "quiz", title: "Quiz: Modern development", minutes: 6, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "Where must a GitHub Actions workflow file be stored to run?", options: ["`.github/actions/`", "`.github/workflows/`", "The repository root", "`.actions/`"], correct: [1], explanation: "Workflows live in `.github/workflows/` as YAML files." },
            { type: "single", prompt: "In a workflow, which key chooses the machine a job runs on?", options: ["`on:`", "`runs-on:`", "`uses:`", "`steps:`"], correct: [1], explanation: "`runs-on: ubuntu-latest` picks a GitHub-hosted Ubuntu runner." },
            { type: "single", prompt: "A new contributor must run the project's tests without installing anything locally. What should they use?", options: ["github.dev", "GitHub Codespaces", "A gist", "GitHub Pages"], correct: [1], explanation: "Codespaces gives a full cloud VM with a terminal. github.dev can't run code." },
            { type: "single", prompt: "Which file defines the environment (tools, extensions, setup commands) for a codespace?", options: ["`.github/workflows/dev.yml`", "`.devcontainer/devcontainer.json`", "`package.json`", "`CODEOWNERS`"], correct: [1], explanation: "Dev containers are configured in `.devcontainer/devcontainer.json`." },
            { type: "single", prompt: "An organization needs centralized Copilot license management and policy controls. Which plan category fits?", options: ["Copilot Free", "Copilot Pro", "Copilot Business (or Enterprise)", "GitHub Pro"], correct: [2], explanation: "Business and Enterprise add organization-level management and policies." },
            { type: "single", prompt: "You assign a GitHub **issue** to Copilot, and it later opens a pull request with a proposed fix. Which capability is this?", options: ["Code completions", "Copilot coding agent", "Dependabot", "github.dev"], correct: [1], explanation: "The Copilot coding agent works on assigned issues in the background and opens a PR for review." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 8
    {
      title: "Project Management with GitHub",
      description: "Projects, layouts, fields, labels, milestones, workflows and insights.",
      items: [
        { kind: "article", title: "GitHub Projects", summary: "Table, board and roadmap layouts; fields, automation and insights.", minutes: 8, blocks: article("17-github-projects.md") },
        practiceProjects,
        {
          kind: "quiz", title: "Quiz: Projects", minutes: 5, passScore: 70, showAnswers: true,
          questions: [
            { type: "multiple", prompt: "Which layouts does a GitHub Project offer? (Choose three.)", options: ["Table", "Board", "Roadmap", "Gantt chart"], correct: [0, 1, 2], explanation: "Projects offer table, board and roadmap layouts. There is no Gantt chart layout." },
            { type: "single", prompt: "You want issues to move to **Done** automatically when they're closed. What do you configure?", options: ["A label", "A project built-in workflow", "A milestone", "CODEOWNERS"], correct: [1], explanation: "Projects' built-in workflows can set status when items are closed or merged." },
            { type: "single", prompt: "You need to group issues for the v2.0 release, with a due date and percent complete. What do you use?", options: ["A label", "A milestone", "A discussion category", "A gist"], correct: [1], explanation: "Milestones track a set of issues and PRs toward a due date." },
            { type: "single", prompt: "Where are **saved replies** stored?", options: ["In each repository", "On your personal account", "In the organization's .github repo", "In a gist"], correct: [1], explanation: "Saved replies belong to your account and can be used in any issue or PR comment." },
            { type: "single", prompt: "Which item type can be added to a project **without** creating an issue in a repository first?", options: ["Draft issue", "Release", "Tag", "Commit"], correct: [0], explanation: "Draft issues live only in the project and can be converted to real issues later." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 9
    {
      title: "Security, Privacy and Administration",
      description: "2FA, passkeys, roles, organizations, EMUs, visibility, branch protection and security features.",
      items: [
        { kind: "article", title: "Account security and access roles", summary: "2FA, passkeys, repository and organization roles, teams and EMUs.", minutes: 8, blocks: article("18-accounts-and-access.md") },
        { kind: "article", title: "Protecting your code", summary: "Visibility, branch protection, rulesets, Dependabot and secret scanning.", minutes: 8, blocks: article("19-protecting-code.md") },
        practiceSecurity,
        {
          kind: "quiz", title: "Quiz: Security and administration", minutes: 7, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "A community manager must label, assign and close issues but **must not** push code. Which repository role follows least privilege?", options: ["Read", "Triage", "Write", "Maintain"], correct: [1], explanation: "Triage manages issues and PRs without write access." },
            { type: "single", prompt: "Which repository visibility makes a repo visible to everyone in your **enterprise**, but not the public?", options: ["Public", "Private", "Internal", "Secret"], correct: [2], explanation: "Internal visibility is for enterprise-wide sharing, ideal for InnerSource." },
            { type: "single", prompt: "A developer tries to push a commit containing an API key, and GitHub **blocks** the push. Which feature did that?", options: ["Dependabot alerts", "Push protection (secret scanning)", "Code scanning", "Branch protection"], correct: [1], explanation: "Push protection stops secrets before they reach the repository." },
            { type: "single", prompt: "Which feature opens pull requests to upgrade a **vulnerable dependency** to a fixed version?", options: ["Dependabot security updates", "CodeQL", "Secret scanning", "GitHub Pages"], correct: [0], explanation: "Dependabot security updates raise PRs for vulnerable dependencies." },
            { type: "single", prompt: "Your company wants its identity provider to create, manage and remove all employees' GitHub accounts. Which option?", options: ["Outside collaborators", "Enterprise Managed Users", "GitHub Pro", "Personal access tokens"], correct: [1], explanation: "With EMUs, the IdP provisions and controls the accounts." },
            { type: "multiple", prompt: "Which can a branch protection rule require before merging into main? (Choose three.)", options: ["Approving reviews", "Passing status checks", "Signed commits", "A Copilot Pro subscription"], correct: [0, 1, 2], explanation: "Reviews, status checks and signed commits are all branch protection options." },
            { type: "single", prompt: "Which sign-in method is passwordless and phishing-resistant?", options: ["SMS codes", "Passkeys", "Recovery codes", "Security questions"], correct: [1], explanation: "Passkeys use device-based cryptography and can satisfy 2FA." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 10
    {
      title: "The GitHub Community",
      description: "Open source, Sponsors, Marketplace, following, InnerSource and discoverability.",
      items: [
        { kind: "article", title: "Open source and the GitHub community", summary: "Benefits, Sponsors, Marketplace, InnerSource and good etiquette.", minutes: 7, blocks: article("20-open-source-community.md") },
        {
          kind: "quiz", title: "Quiz: Community", minutes: 5, passScore: 70, showAnswers: true,
          questions: [
            { type: "single", prompt: "What is **InnerSource**?", options: ["Open-sourcing all company code", "Applying open-source collaboration practices inside an organization", "A paid GitHub plan", "A type of runner"], correct: [1], explanation: "InnerSource brings open-source workflows (shared repos, PRs, transparency) inside a company." },
            { type: "single", prompt: "How can you financially support an open-source maintainer through GitHub?", options: ["GitHub Sponsors", "Starring 100 repos", "GitHub Marketplace", "Opening issues"], correct: [0], explanation: "GitHub Sponsors enables one-time and recurring sponsorships." },
            { type: "single", prompt: "Which file adds a **Sponsor** button to a repository?", options: [".github/FUNDING.yml", "SPONSORS.md", "README.md", "package.json"], correct: [0], explanation: "FUNDING.yml configures the Sponsor button." },
            { type: "single", prompt: "Where would you find reusable Actions and third-party apps to extend GitHub?", options: ["GitHub Marketplace", "GitHub Sponsors", "The Wiki", "Gists"], correct: [0], explanation: "The Marketplace lists Actions and Apps." },
            { type: "single", prompt: "You want to see a developer's public activity in your dashboard feed. What do you do?", options: ["Star their repos", "Follow them", "Fork their repos", "Watch them"], correct: [1], explanation: "Following a user or organization shows their activity in your feed." },
          ],
        },
      ],
    },
    // ───────────────────────────────── 11
    {
      title: "Exam Prep and Capstone",
      description: "Exam technique, the full GitHub Flow capstone, and a mock exam.",
      items: [
        { kind: "article", title: "Exam preparation guide", summary: "What to expect, common mistakes and a final-week study plan.", minutes: 7, blocks: article("21-exam-survival.md") },
        { kind: "lab", title: "Capstone: Fix a bug with the GitHub Flow", summary: "Issue → branch → fix → PR → merge → cleanup.", lab: "gh-found-capstone-github-flow", minutes: 25 },
        {
          kind: "quiz", title: "Mock exam: GitHub Foundations", summary: "30 exam-style questions across all seven domains.", minutes: 40, passScore: 75, shuffle: true, showAnswers: true,
          questions: [
            // Domain 1: Git and GitHub basics
            { type: "single", prompt: "Which best describes the purpose of version control?", options: ["Making code run faster", "Tracking changes over time so you can review history, collaborate and restore earlier versions", "Compressing files", "Hosting websites"], correct: [1], explanation: "Version control records who changed what, when and why, and lets you go back." },
            { type: "single", prompt: "Which is **not** a Git concept?", options: ["Commit", "Branch", "Pull request", "Repository"], correct: [2], explanation: "Pull requests are a GitHub feature." },
            { type: "single", prompt: "What are the steps of the GitHub Flow, in order?", options: ["Merge → branch → commit → PR", "Branch → commit → open PR → review → merge → delete branch", "Fork → reset → push → tag", "Commit to main → deploy → open PR"], correct: [1], explanation: "That's the GitHub Flow. main stays deployable." },
            { type: "single", prompt: "Which account type is an umbrella over multiple organizations with centralized policies and billing?", options: ["Personal account", "Organization", "Enterprise account", "Team"], correct: [2], explanation: "Enterprise accounts sit above organizations." },
            { type: "single", prompt: "In an issue comment, how do you notify the `frontend` team in the `octo-org` organization?", options: ["`#frontend`", "`@octo-org/frontend`", "`!frontend`", "`/notify frontend`"], correct: [1], explanation: "Teams are mentioned as @org/team-name." },
            { type: "single", prompt: "Which tool is best for someone who wants a graphical app for local Git work on Windows or macOS?", options: ["GitHub Mobile", "GitHub Desktop", "github.dev", "Codespaces"], correct: [1], explanation: "GitHub Desktop is a GUI for Git on your computer." },
            { type: "single", prompt: "Which command shows unstaged changes line by line?", options: ["`git log`", "`git diff`", "`git status`", "`git show-branch`"], correct: [1], explanation: "`git diff` shows working-directory changes not yet staged." },
            { type: "single", prompt: "Which undo is safe on a branch that teammates have already pulled?", options: ["`git reset --hard`", "`git commit --amend` and force-push", "`git revert`", "Rebase and force-push"], correct: [2], explanation: "Revert adds a commit instead of rewriting history." },
            // Domain 2: Repositories
            { type: "single", prompt: "Which page shows recent merged PRs, opened issues and active contributors for a repository?", options: ["Insights → Pulse", "Settings → General", "Actions", "Wiki"], correct: [0], explanation: "Pulse summarizes recent activity." },
            { type: "single", prompt: "An organization wants a default CONTRIBUTING.md for every repo that doesn't have its own. Where should it go?", options: ["In every repo's root", "In a repository named `.github` in the organization", "In a gist", "In the org's wiki"], correct: [1], explanation: "The org-level `.github` repository provides default community health files." },
            { type: "single", prompt: "In CODEOWNERS, two patterns match the same file. Which applies?", options: ["The first matching pattern", "The last matching pattern", "Both owners must approve", "Neither"], correct: [1], explanation: "The last matching pattern takes precedence." },
            { type: "single", prompt: "You want to try a new GitHub feature before it's generally available. Where do you look?", options: ["Feature preview in your profile menu", "Repository Settings → Danger Zone", "GitHub Sponsors", "The Marketplace"], correct: [0], explanation: "Feature preview lets you opt in to preview features." },
            // Domain 3: Collaboration
            { type: "multiple", prompt: "Which keywords in a PR description close a linked issue when merged into the default branch? (Choose two.)", options: ["`Fixes #9`", "`Resolves #9`", "`See #9`", "`Related to #9`"], correct: [0, 1], explanation: "close/fix/resolve and their variants are closing keywords. 'See' and 'related to' only link." },
            { type: "single", prompt: "Which watch setting notifies you only about threads you're participating in or @mentioned in?", options: ["All Activity", "Participating and @mentions", "Ignore", "Starred"], correct: [1], explanation: "It's the default watch setting." },
            { type: "single", prompt: "A reviewer wants to propose an exact code change the author can apply with one click. What should they use?", options: ["A suggested change in the review", "A new issue", "A gist", "A discussion poll"], correct: [0], explanation: "Suggested changes can be committed directly from the PR." },
            { type: "single", prompt: "You need longer project documentation with multiple pages, editable by collaborators, but not a full website. What fits best?", options: ["Wiki", "Gist", "GitHub Pages", "Release notes"], correct: [0], explanation: "Wikis host multi-page documentation for a repository." },
            { type: "single", prompt: "Where do you define an issue **form** with dropdowns and required fields?", options: ["A `.yml` file in `.github/ISSUE_TEMPLATE/`", "README.md", "CODEOWNERS", ".gitignore"], correct: [0], explanation: "Issue forms are YAML files in the ISSUE_TEMPLATE folder." },
            // Domain 4: Modern development
            { type: "single", prompt: "Which GitHub Actions event lets you run a workflow manually from a button?", options: ["`push`", "`schedule`", "`workflow_dispatch`", "`pull_request`"], correct: [2], explanation: "`workflow_dispatch` enables manual runs." },
            { type: "single", prompt: "By default, how do multiple jobs in one workflow run?", options: ["In parallel", "Sequentially", "Only the first one runs", "Randomly"], correct: [0], explanation: "Jobs run in parallel unless you use `needs:`." },
            { type: "single", prompt: "You press `.` on a repository page. What opens?", options: ["A codespace with a terminal", "The github.dev web editor", "GitHub Desktop", "The Actions tab"], correct: [1], explanation: "github.dev opens a lightweight browser editor with no terminal." },
            { type: "single", prompt: "Which Copilot capability plans and edits across multiple files in your IDE, runs commands and iterates on a task?", options: ["Code completions", "Agent mode", "Saved replies", "Dependabot"], correct: [1], explanation: "Agent mode works through multi-step tasks in the IDE." },
            // Domain 5: Projects
            { type: "single", prompt: "Which Project layout is best for visualizing work over weeks and months?", options: ["Table", "Board", "Roadmap", "Wiki"], correct: [2], explanation: "The roadmap layout shows items on a timeline." },
            { type: "single", prompt: "Which custom field type models two-week sprints in GitHub Projects?", options: ["Text", "Number", "Iteration", "Label"], correct: [2], explanation: "Iteration fields represent time-boxed cycles." },
            { type: "single", prompt: "Which feature helps a manager see charts like 'open items by status over time'?", options: ["Project insights", "Pulse", "Gists", "Traffic"], correct: [0], explanation: "Project insights build charts from project data." },
            // Domain 6: Security and admin
            { type: "single", prompt: "A contractor needs access to two repositories only, without becoming an organization member. What are they?", options: ["Owner", "Billing manager", "Outside collaborator", "Moderator"], correct: [2], explanation: "Outside collaborators have repo-specific access without membership." },
            { type: "single", prompt: "Which feature finds vulnerabilities in **your own code** using static analysis such as CodeQL?", options: ["Dependabot alerts", "Code scanning", "Secret scanning", "Branch protection"], correct: [1], explanation: "Code scanning analyzes your code. Dependabot covers dependencies." },
            { type: "single", prompt: "Which role can manage a repository **without** access to sensitive or destructive settings like deleting it?", options: ["Write", "Maintain", "Admin", "Triage"], correct: [1], explanation: "Maintain sits just below Admin." },
            { type: "single", prompt: "What's an advantage of **rulesets** over classic branch protection rules?", options: ["Multiple rulesets can layer, apply to tags, and be set at the organization level", "They make repos public", "They replace 2FA", "They're only for forks"], correct: [0], explanation: "Rulesets are layered, flexible, and can target branches and tags across repos." },
            // Domain 7: Community
            { type: "single", prompt: "Your company wants teams to discover and contribute to each other's code, without making it public. What's the best approach?", options: ["Public repos", "InnerSource with internal repository visibility", "Secret gists", "Disable pull requests"], correct: [1], explanation: "Internal visibility plus open-source practices is InnerSource." },
            { type: "single", prompt: "You want to bookmark a repository and show appreciation, **without** notifications. What do you do?", options: ["Watch it", "Star it", "Fork it", "Sponsor it"], correct: [1], explanation: "Stars are bookmarks and appreciation; watching controls notifications." },
          ],
        },
      ],
    },
  ],
};
