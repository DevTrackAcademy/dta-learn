So far your repository only exists on your computer. A **remote** lets you store a copy on GitHub so you can back up your work and share it with others.

## Remotes

A **remote** is another copy of your repository, usually on GitHub. When you clone a repository, Git automatically names the source **`origin`**.

```bash
git clone https://github.com/octo-org/team-project.git   # copy a repo (full history)
git remote -v                                            # show where origin points
git remote add origin https://github.com/you/repo.git    # connect an existing local repo
```

## The four main commands

| Command | What it does | Changes your files? |
| --- | --- | --- |
| `git push` | Uploads your commits to the remote | No |
| `git fetch` | Downloads new commits into `origin/*` tracking branches | **No** |
| `git pull` | `fetch` + merge into your current branch | Yes |
| `git clone` | Copies the whole repository the first time | Creates them |

:::info fetch vs pull is a common exam question
`git fetch` only downloads. It updates `origin/main` so you can see what changed (`git log main..origin/main`) without touching your work. `git pull` fetches **and** merges.
:::

## Pushing a new branch

```bash
git checkout -b add-docs
# ...make changes and commit...
git push -u origin add-docs
```

`-u` (`--set-upstream`) links your local `add-docs` branch to `origin/add-docs`. After that, plain `git push` and `git pull` know which remote branch to use.

## "Rejected: the remote contains work that you do not have"

This means a teammate pushed new commits first. Git won't overwrite their work. Pull their changes, then push again:

```bash
git pull        # merge their work into yours
git push        # now it succeeds
```

:::danger Avoid --force
`git push --force` replaces the remote branch with your version and can **delete your teammates' commits**. Don't use it on shared branches. If you must force-push, `--force-with-lease` is safer because it refuses to overwrite work you haven't seen.
:::

## HTTPS or SSH?

You can connect to GitHub over **HTTPS** (authenticate with a personal access token or a credential manager, *not* your password) or **SSH** (authenticate with an SSH key added to your account). Both work equally well.

## Forks

A **fork** is **your own copy of someone else's repository on GitHub**, under your account. Forks let you contribute to projects where you don't have write access:

1. **Fork** the project on GitHub.
2. **Clone** your fork.
3. Create a branch, commit, and **push to your fork**.
4. Open a **pull request** from your fork to the original repository (the **upstream**).

| | Clone | Fork | Template |
| --- | --- | --- | --- |
| Where the copy lives | Your computer | GitHub, your account | GitHub, your account |
| Keeps history? | Yes | Yes | No, starts fresh |
| Linked to the original? | Via `origin` | Yes, can open PRs upstream and sync | No |
| Typical use | Work locally | Contribute to other people's projects | Start a new project from a starter repo |

:::tip Keeping a fork up to date
Click **Sync fork** on GitHub, or add the original as a second remote: `git remote add upstream <url>`, then `git fetch upstream`.
:::

## In the next lab

The lab has no internet access, so it uses a local bare repository as the remote. You'll clone it, push a branch, pull a teammate's new commit, merge your branch into `main`, and push the result.
