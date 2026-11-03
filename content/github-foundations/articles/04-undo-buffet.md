Git has several ways to undo changes. Some are safe at any time, and some rewrite history. This article explains which command to use in each situation.

## Check before you undo

```bash
git status               # what has changed?
git diff                 # unstaged changes
git diff --staged        # staged changes
git log --oneline        # history
git show <hash>          # what one commit changed
git log -S "DEBUG"       # find commits that added or removed the text "DEBUG"
```

## Undo commands

| Situation | Command | Safe after pushing? |
| --- | --- | --- |
| Discard *uncommitted* edits to a file | `git restore <file>` (older Git: `git checkout -- <file>`) | n/a, nothing was committed |
| Unstage a file (keep the edits) | `git restore --staged <file>` (older: `git reset HEAD <file>`) | n/a |
| Fix the **last** commit's message or add a forgotten file | `git commit --amend` | ❌ No, it rewrites history |
| Undo the last commit but keep the changes | `git reset --soft HEAD~1` | ❌ No |
| Undo an older commit by adding a new "opposite" commit | `git revert <hash>` | ✅ **Yes** |
| Delete the last commit **and** its changes | `git reset --hard HEAD~1` | ❌ No |

:::danger reset --hard deletes uncommitted work
`git reset --hard` permanently discards changes in your working directory without asking for confirmation. Check the command carefully before you run it.
:::

## The main rule: revert shared history, don't rewrite it

`amend` and `reset` **rewrite history**: they replace commits with new ones that have different hashes. That's fine for commits that only exist on your computer. But if you already **pushed** those commits, your teammates have the old versions, and their history no longer matches yours.

`git revert` instead creates a **new commit** that undoes an earlier one. The original commit stays in the history:

```text
a1 Create project
b2 Add debug logging           <- the change to undo
c3 Update config
d4 Revert "Add debug logging"
```

:::tip revert without the editor
`git revert --no-edit <hash>` keeps the default message ("Revert …") and skips opening an editor.
:::

## .gitignore: files Git should never track

A `.gitignore` file lists patterns for files Git should ignore:

```gitignore
# secrets
*.env
# generated files
*.log
node_modules/
.DS_Store
```

- `*` matches anything, and a trailing `/` means "directory".
- Commit `.gitignore` itself so everyone on the team uses the same rules.
- It only affects **untracked** files. If `secrets.env` was already committed, adding it to `.gitignore` won't remove it from history.

:::warning Already committed a password?
Treat it as **leaked**. Change (rotate) the password immediately. Deleting the file in a new commit doesn't remove it from history. Section 9 covers **push protection**, which blocks secrets before they're pushed.
:::

GitHub offers ready-made `.gitignore` templates for most languages when you create a repository.

## In the next lab

You'll discard uncommitted changes to a file, fix a commit message with `--amend`, undo a commit with `git revert`, and ignore secret and log files with `.gitignore`.
