Git and GitHub are related, but they are not the same thing. Git is a tool that tracks changes to files. GitHub is a website and platform built around that tool.

::video[Git vs GitHub](https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/github-foundations/videos/fd1e949a-v2-git-vs-github-music.mp4)

## Version control: the problem

Without version control, a project folder often looks like this:

```text
report.docx
report_final.docx
report_final_v2.docx
report_final_v2_reviewed.docx
```

**Version control** tracks every change to a set of files over time. You can see *what* changed, *who* changed it, *when*, and *why*, and you can go back to any earlier version. It also lets many people work on the same files without overwriting each other's work.

## Git: the tool

**Git** is a free, open-source **distributed version control system**. Linus Torvalds created it in 2005 to manage the Linux kernel.

- It runs **on your computer**.
- It works **offline**.
- **Distributed** means every copy of the repository has the *full history*. If one computer is lost, the history still exists on every other copy.

## GitHub: the platform

**GitHub** is a **cloud platform that hosts Git repositories** and adds collaboration features on top:

- Issues, pull requests, discussions and code review
- GitHub Actions for automation and CI/CD
- Projects for planning
- Security features like Dependabot and secret scanning
- Codespaces and Copilot
- Social features: profiles, stars, followers, Sponsors

| | Git | GitHub |
| --- | --- | --- |
| What it is | Version control software | A hosting and collaboration platform |
| Where it runs | Your computer | The cloud (github.com), or GitHub Enterprise Server |
| Made by | Linus Torvalds and the community | GitHub, Inc. (owned by Microsoft) |
| Needs the other? | No | Yes, it's built on Git |
| Cost | Free, open source | Free tier plus paid plans |

:::warning Exam trap
"Which one do you need installed locally to make commits?" → **Git**. "Which one provides pull requests and issues?" → **GitHub**. Pull requests are **not** a Git feature. They're a GitHub feature built on top of Git branches.
:::

## Key Git vocabulary

| Term | Meaning |
| --- | --- |
| **Repository (repo)** | A project folder plus its entire history (stored in the hidden `.git` folder) |
| **Commit** | A saved snapshot of the project, with a message, an author and a unique ID (hash) |
| **Branch** | A movable pointer to a commit; an independent line of work |
| **Merge** | Combining the work of one branch into another |
| **Clone** | A full local copy of a remote repository |
| **Remote** | A copy of the repo somewhere else, usually on GitHub (named `origin` by default) |
| **Push / Pull** | Send your commits to the remote / bring the remote's commits to you |

## Other ways to use GitHub

You don't have to use the terminal:

- **github.com** in a browser: edit files, open pull requests and manage everything.
- **GitHub Desktop**: a free app for Windows and macOS that lets you clone, commit, branch, push and pull using buttons.
- **GitHub Mobile**: iOS and Android apps for checking notifications and reviewing and merging pull requests.
- **GitHub CLI (`gh`)**: GitHub features from the terminal.

Section 4 covers Desktop and Mobile in more detail. The next article explains how Git stores your work, and then you'll make your first commit.
