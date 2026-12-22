Most Git concepts become clear once you understand one idea: the **three areas** where your changes can be.

::video[The Three Areas of Git](https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/github-foundations/videos/6ac01193-v3-three-areas-of-git.mp4)

## Snapshots, not diffs

Every commit is a **snapshot** of your whole project at that moment. (Git stores unchanged files only once, so this doesn't waste space.) Each commit also records:

- its **parent** commit(s), which link commits together into a history
- the **author**, a **timestamp** and a **message**
- a unique ID called a **hash**, like `a1b2c3d`

If any part of a commit changes, its hash changes too. This makes Git history tamper-evident.

## The three areas

| Area | What it contains | How changes get there |
| --- | --- | --- |
| **Working directory** | The files you see and edit | You edit them |
| **Staging area** (the *index*) | The changes that will go into the *next* commit | `git add` |
| **Repository** (`.git`) | All your commits | `git commit` |

The flow is always the same:

1. Edit files in the **working directory**.
2. Choose which changes to include with `git add`. They move to the **staging area**.
3. Save the staged changes permanently with `git commit`. They become a commit in the **repository**.

:::info Why have a staging area?
It lets you commit *some* changes and not others. If you fixed a bug and also started a new feature, you can stage and commit only the bug fix. Small, focused commits make history easier to read.
:::

## Essential commands

```bash
git --version                      # check that Git is installed
git config --global user.name "Ada Lovelace"
git config --global user.email "ada@example.com"
git init                           # turn this folder into a repo (creates .git)
git status                         # show what has changed
git add README.md                  # stage one file
git add .                          # stage everything in this folder
git commit -m "Add README"         # commit what's staged
git log --oneline                  # list commits
git diff                           # show unstaged changes, line by line
```

`git config --global` writes to your user's config file, so the setting applies to every repo. Without `--global`, it applies to the current repo only.

:::tip Aliases
`git config --global alias.st status` lets you type `git st` instead of `git status`. You'll set this up in the lab.
:::

## File states

`git status` groups files into these states:

- **Untracked**: Git sees the file but isn't tracking it yet.
- **Modified**: tracked, and changed since the last commit.
- **Staged**: changed and ready to go into the next commit.
- **Unmodified**: no changes since the last commit.

## Writing good commit messages

A good message completes the sentence "If applied, this commit will…":

- ✅ `Add login rate limiting`
- ✅ `Fix crash when cart is empty`
- ❌ `stuff`
- ❌ `changes`
- ❌ `fix`

Clear messages make it easy for you and your team to understand the history later.

## main vs master

Older versions of Git name the first branch **master**. GitHub uses **main** as the default for new repositories, and newer Git versions let you configure the default name. The lab sandbox uses an older Git that still creates master, so you'll rename it with `git branch -m main`.

## In the next lab

You'll create a Git alias, create a repository, write a README, make your first commit, and rename the branch to `main`.
