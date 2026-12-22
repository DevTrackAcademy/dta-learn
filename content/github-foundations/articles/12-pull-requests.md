A **pull request** (PR) is a request to merge changes from one branch into another. It's where code review, automated checks and discussion about a change happen.

::video[Pull Requests: From Branch to Merge](https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/github-foundations/videos/ea77b15c-v7-pull-requests.mp4)

## Parts of a pull request

| Part | What it is |
| --- | --- |
| **Base** ← **compare** | The *compare* branch is merged into the *base* branch (usually `main`) |
| **Conversation** | The description plus comments |
| **Commits** | The commits on the branch |
| **Checks** | GitHub Actions and other status checks |
| **Files changed** | The diff, where reviews happen |

The sidebar shows **reviewers, assignees, labels, projects, milestone** and **Development** (linked issues).

## Draft pull requests

Open a PR as a **draft** to share work in progress and run checks without asking for a review. When it's ready, click **Ready for review**. Draft PRs can't be merged.

## Linking pull requests to issues

Write a **closing keyword** in the PR description (or a commit message):

```text
Fixes #7
Closes #12, resolves #15
```

Keywords: **close, closes, closed, fix, fixes, fixed, resolve, resolves, resolved**. When the PR is merged **into the default branch**, the linked issues close automatically. You can also link issues manually in the **Development** sidebar.

:::warning Only the default branch
Closing keywords only work when the PR is merged into the repository's **default branch**. Merging into another branch, such as `develop`, won't close the issue.
:::

## Code review

Reviewers open **Files changed**, comment on specific lines, and submit a review as one of:

| Review | Meaning |
| --- | --- |
| **Comment** | General feedback, without approving or blocking |
| **Approve** | Ready to merge |
| **Request changes** | Must be fixed before merging |

Useful review tools:

- **Suggested changes**: the reviewer proposes exact code, and the author clicks **Commit suggestion** to apply it.
- **Viewed** checkboxes to track progress through large diffs.
- **Re-request review** after pushing fixes.
- **CODEOWNERS** automatically request the right reviewers.

## Merging

The merge button has three options:

| Method | Result in `main` |
| --- | --- |
| **Create a merge commit** | All branch commits plus a merge commit (default) |
| **Squash and merge** | All branch commits combined into **one** new commit |
| **Rebase and merge** | Branch commits replayed on top of `main`, with no merge commit |

Admins can allow or disallow each method in the repository settings. **Auto-merge** merges a PR automatically once its requirements (reviews, checks) are met. A **merge queue** groups PRs and tests them together before they're merged, which helps busy repositories.

After merging, click **Delete branch** to keep the repository tidy.

:::tip Writing good pull requests
Keep PRs small. Explain *why* the change is needed in the description. Add screenshots for UI changes. Link the related issue.
:::

## In the next article

Gists, wikis and GitHub Pages: three ways to share and document things.
