A merge conflict happens when Git can't combine two sets of changes automatically. It doesn't mean anything is broken. Git is asking you to decide which version to keep.

## When conflicts happen

Git merges automatically when changes touch **different lines** (or different files). A conflict happens only when both branches changed **the same lines** of the same file, or when one branch edited a file that the other branch deleted.

## What a conflict looks like

```bash
$ git merge dark-theme
Auto-merging settings.txt
CONFLICT (content): Merge conflict in settings.txt
Automatic merge failed; fix conflicts and then commit the result.
```

Open the file:

```text
Font size: 14
Language: English
<<<<<<< HEAD
Theme: light
=======
Theme: dark
>>>>>>> dark-theme
```

| Marker | Meaning |
| --- | --- |
| `<<<<<<< HEAD` | Start of **your** version (the branch you're on) |
| `=======` | Divider between the two versions |
| `>>>>>>> dark-theme` | End of **their** version (the branch you're merging in) |

## Resolving a conflict

1. Edit the file so it contains the version you want. You can keep yours, keep theirs, or combine them.
2. **Delete all three marker lines.**
3. Run `git add settings.txt` to mark the file as resolved.
4. Run `git commit` to finish the merge. (`--no-edit` keeps the default message.)

```bash
git status            # lists conflicted files as "both modified"
nano settings.txt     # fix the file
git add settings.txt
git commit --no-edit
```

:::danger Don't commit the markers
If you commit the `<<<<<<<` lines, the file will be broken. Check for leftover markers before committing. Most editors, and GitHub, highlight them.
:::

:::tip Cancelling a merge
`git merge --abort` returns everything to how it was before you ran `git merge`.
:::

## Conflicts on GitHub

When a pull request has conflicts, GitHub shows **"This branch has conflicts that must be resolved"**. For simple conflicts you can click **Resolve conflicts** and fix them in the browser. For complex ones, resolve them locally and push.

## Avoiding conflicts

- Keep branches **short-lived** and merge small changes often.
- **Pull** from `main` regularly so your branch stays up to date.
- Coordinate with your team so two people don't rewrite the same file at the same time.

## In the next lab

You'll start a merge that conflicts, read the conflict markers, resolve the conflict and complete the merge. Then you'll merge a branch that changed different lines and see Git merge it automatically.
