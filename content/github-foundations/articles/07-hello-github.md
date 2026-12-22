You now know the core of Git. This article introduces GitHub: the types of accounts, the GitHub Flow workflow, and how to find your way around github.com.

::video[GitHub Accounts, the GitHub Flow and the Interface](https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/github-foundations/videos/c0cbbfe2-v5-github-accounts-and-flow.mp4)

## Three kinds of accounts

| Account | What it is | Plans |
| --- | --- | --- |
| **Personal account** | Your individual identity on GitHub: your repos and your contribution graph. One per person. | GitHub Free, GitHub Pro |
| **Organization** | A shared account for a team or company. People join it with their personal accounts. It owns repos, teams and settings. | GitHub Free (for orgs), GitHub Team |
| **Enterprise account** | Sits above multiple organizations and provides central policies, billing and identity management. | GitHub Enterprise Cloud, GitHub Enterprise Server (self-hosted) |

:::warning Exam trap
You **don't** create a separate account to join a company's GitHub. You use your **personal account** and get invited to the **organization**. The exception is **Enterprise Managed Users** (Section 9), where the company creates and controls the accounts.
:::

## The GitHub Flow

The **GitHub Flow** is a simple, branch-based workflow. It appears throughout the exam:

1. **Create a branch** from `main`. `main` should always be deployable.
2. **Make changes** and commit them to your branch.
3. **Open a pull request** to propose merging your branch into `main`.
4. **Discuss and review.** Teammates comment, automated checks run, and you push fixes.
5. **Merge** the pull request into `main` (and deploy).
6. **Delete the branch.**

There are no long-lived release branches. This workflow suits teams that deploy often.

## Getting around github.com

- **Dashboard** (github.com when signed in): activity from people and repositories you follow.
- **Repository tabs**: Code, Issues, Pull requests, Discussions, Actions, Projects, Wiki, Security, Insights, Settings. (Some only appear if enabled or if you have permission.)
- **Command palette**: press **Ctrl+K** (Cmd+K on Mac) to search and jump anywhere.
- **Keyboard shortcuts**: press **?** on any page to see them. Press **.** in a repo to open the github.dev editor (Section 7).

## Creating a repository

The **New repository** page asks for:

- **Owner**: you or an organization.
- **Name** and description.
- **Visibility**: **Public** (anyone can see it) or **Private** (only people you give access). Organizations in an enterprise also have **Internal** (everyone in the enterprise).
- Optional starter files: a **README**, a **.gitignore** template and a **license**.
- Optionally, a **template repository** to start from.

## GitHub Desktop and GitHub Mobile

The exam expects you to know **when** to use each:

| Tool | Best for |
| --- | --- |
| **GitHub Desktop** (Windows, macOS) | People who prefer a graphical app for local Git work: clone, view diffs, stage individual lines, commit, branch, push, pull and resolve simple conflicts. |
| **GitHub Mobile** (iOS, Android) | Working away from your desk: the notifications inbox, triaging issues, reviewing and **merging** pull requests, and commenting. Not designed for writing code. |

:::tip How to remember it
GitHub Desktop = Git with a graphical interface, on your computer. GitHub Mobile = GitHub's collaboration features on your phone.
:::

## In the next article

You'll connect your local repository to a remote and learn clone, push, pull, fetch and forks.
