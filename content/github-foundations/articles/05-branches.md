A branch lets you work on a change separately from the main line of work. If the change works, you merge it in. If it doesn't, you delete the branch and nothing else is affected.

::video[Branches, Merging and Tags](https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/github-foundations/videos/3ccae048-v4-branches-merging-tags.mp4)

## What a branch is

A branch is a **lightweight, movable pointer to a commit**. Creating one doesn't copy your files; Git just stores the hash of the commit the branch points to. This is why branches are cheap to create and you should use them often.

**HEAD** shows where you are. It normally points to the branch you're on. When you commit, the current branch moves forward to the new commit, and HEAD moves with it.

```text
          C  <- feature/login (HEAD)
         /
A --- B      <- main
```

## Branch commands

```bash
git branch                       # list branches; * marks the current one
git branch feature/login         # create a branch (don't switch)
git checkout feature/login       # switch to it   (newer Git: git switch feature/login)
git checkout -b feature/login    # create + switch (newer: git switch -c feature/login)
git branch -d feature/login      # delete a merged branch
git branch -m main               # rename the current branch
git log --oneline --graph --all  # show all branches as a graph
```

:::info switch and restore
Git 2.23 split the `checkout` command into `git switch` (for branches) and `git restore` (for files). Both work on modern Git. The lab sandbox uses an older Git, so the labs use `checkout`. The exam accepts either.
:::

## Merging

You always merge **into the branch you're currently on**:

```bash
git checkout main
git merge feature/login
```

There are two possible outcomes:

**Fast-forward.** If `main` has no new commits since you created the branch, Git simply moves `main` forward to the branch's latest commit. No new commit is created.

**Three-way merge.** If both branches have new commits, Git creates a **merge commit** with two parents.

```text
A --- B --- D ----- M   <- main
       \           /
        C --------      <- feature
```

Try both outcomes yourself. Merge `feature` into `main` to get a merge commit. Then create a new branch, commit on it and merge it back: `main` hasn't moved in the meantime, so this time it's a fast-forward.

::interactive[git-branch-graph]{"title":"Merge it yourself","width":"wide","props":{"start":"branched"}}

`git merge --no-ff` creates a merge commit even when a fast-forward is possible. GitHub's default **Create a merge commit** button works this way, so the history shows each feature arriving as one unit.

## Tags

A **tag** is a pointer that **never moves**. Tags are used to mark releases:

```bash
git tag v1.0
git push origin v1.0
```

On GitHub, **Releases** are built on tags and add release notes and downloadable files.

## Naming conventions

Teams often use prefixes for branch names: `feature/…`, `fix/…`, `docs/…`, `chore/…`. Git doesn't require this, but clear names help everyone understand what each branch is for.

## In the next lab

You'll create a `feature/contact-page` branch, commit a new file on it, see that the file doesn't exist on `main`, merge the branch (a fast-forward), tag the result as `v1.0`, and delete the branch.
