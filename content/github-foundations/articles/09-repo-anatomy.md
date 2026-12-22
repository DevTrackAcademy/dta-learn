Besides your code, a repository usually contains a set of special files. GitHub recognises these files and uses them to help people understand, use and contribute to your project.

::video[Key Repository Files, Templates and Insights](https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/github-foundations/videos/961123d8-v6-repo-files-templates-insights.mp4)

## Files the exam asks about

| File | Where | What it does |
| --- | --- | --- |
| `README.md` | root, `docs/` or `.github/` | The front page: what the project is, how to install it, how to use it. |
| `LICENSE` | root | What others may legally do with your code. **No license = all rights reserved.** |
| `CONTRIBUTING.md` | root, `docs/` or `.github/` | How to contribute. GitHub links to it when people open issues and PRs. |
| `CODE_OF_CONDUCT.md` | root, `docs/` or `.github/` | Expected behaviour in the community. |
| `SECURITY.md` | root, `docs/` or `.github/` | How to report vulnerabilities **privately**. |
| `SUPPORT.md` | root, `docs/` or `.github/` | Where to get help. |
| `CODEOWNERS` | `.github/`, root or `docs/` | Who is automatically asked to review changes to which paths. |
| `.github/ISSUE_TEMPLATE/` | `.github/` | Issue templates and issue forms. |
| `.github/pull_request_template.md` | `.github/` | Pre-fills the PR description. |
| `.github/workflows/*.yml` | `.github/workflows/` | GitHub Actions workflows. |
| `.github/FUNDING.yml` | `.github/` | Adds a **Sponsor** button to the repo. |

These are called **community health files**. An organization can create a repository named **`.github`** to provide **default** community health files for all of its repos that don't have their own.

:::tip Community standards checklist
**Insights → Community standards** (on public repos) shows which recommended files your repository is missing.
:::

## CODEOWNERS

```text
# .github/CODEOWNERS
*            @octo-org/core-team
/docs/       @docs-team
*.css        @design-team
```

- Each line has a path pattern followed by one or more users or teams.
- **The last matching pattern wins.**
- Code owners are automatically **requested as reviewers** on pull requests that change their files. With a branch protection rule, you can **require** their approval.

## Templates and branches

- A **template repository** (Settings → *Template repository*) lets people click **Use this template** to create a new repo with the same files and folders but a **fresh history**.
- Every repo has a **default branch** (usually `main`). It's the branch people see first, the base for new pull requests, and the branch where closing keywords take effect.
- Use branches to organise work, and protect important branches (Section 9).

## Adding files without a terminal

On github.com you can use **Add file → Create new file** or **Upload files**, edit any file with the pencil icon, and commit directly to a branch or to a new branch. This is useful for small changes such as documentation fixes.

## Insights

| Feature | Shows |
| --- | --- |
| **Pulse** | A summary of recent activity: merged PRs, opened issues, contributors |
| **Contributors** | Who contributed, and how much |
| **Traffic** | Views, clones and referring sites (visible to people with push access) |
| **Commits / Code frequency** | Activity over time |
| **Dependency graph** | Your dependencies and dependents, used by Dependabot |
| **Network / Forks** | Branches and forks |
| **Stars** ⭐ | Bookmarks, and a public sign that people like the project |

**Feature preview** (in your profile menu) lets you try new GitHub features before they're generally available.

## In the next article

You'll learn Markdown, the formatting language used in READMEs, issues, pull requests and comments, including the extra features GitHub adds.
