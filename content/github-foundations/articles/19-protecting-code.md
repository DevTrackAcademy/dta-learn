After securing accounts, the next step is protecting the repository itself: who can see it, how changes reach important branches, and how GitHub finds security problems.

::video[Branch Protection and Security Features](https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/github-foundations/videos/bc63b987-v11-branch-protection-and-security.mp4)

## Repository visibility

| Visibility | Who can see it |
| --- | --- |
| **Public** | Everyone on the internet |
| **Private** | Only people who are given access |
| **Internal** | Everyone in your **enterprise** (only for organizations owned by an enterprise). Used for InnerSource |

Change visibility under **Settings → General → Danger Zone**. Making a private repo public exposes its **entire history**, so check it for secrets first.

## Branch protection rules

**Settings → Branches** lets you protect important branches like `main`. Common rules:

- **Require a pull request before merging** (no direct pushes)
- **Require approvals** (for example, 2), and **require review from Code Owners**
- **Dismiss stale approvals** when new commits are pushed
- **Require status checks to pass** (your CI must succeed)
- **Require conversation resolution**
- **Require signed commits** and **require linear history**
- **Block force pushes** and **block deletions**

## Rulesets

**Rulesets** are a newer, more flexible way to protect branches **and tags**:

- **Multiple rulesets** can apply at the same time, and their rules combine.
- They can be set at the **repository** or **organization** level.
- They can be **active**, or on some plans run in **evaluate** mode to test them without blocking anyone.
- **Bypass lists** let specific roles, teams or apps skip them.
- Anyone with read access can **see** which rules apply.

:::tip How to tell them apart
Branch protection rules: one rule per branch pattern, in one repo. Rulesets: layered rules that can cover many repos across an organization, and tags as well as branches.
:::

## GitHub's security features

| Feature | What it does |
| --- | --- |
| **Dependency graph** | Lists your project's dependencies |
| **Dependabot alerts** | Warns you when a dependency has a **known vulnerability** |
| **Dependabot security updates** | Opens PRs that upgrade vulnerable dependencies to a fixed version |
| **Dependabot version updates** | Opens PRs to keep dependencies up to date, configured in `.github/dependabot.yml` |
| **Secret scanning** | Finds committed secrets (API keys, tokens) and alerts you |
| **Push protection** | **Blocks** a push that contains a secret *before* it reaches GitHub |
| **Code scanning** (for example, with **CodeQL**) | Static analysis that finds vulnerabilities in **your own** code, shown as alerts and in PRs |
| **Security advisories** | Privately discuss, fix and publish a vulnerability in your project |
| **`SECURITY.md`** | Tells people how to report vulnerabilities privately |

Many of these features are **free for public repositories**. For private and internal repositories in organizations, secret scanning and code scanning are paid add-ons (GitHub Secret Protection and GitHub Code Security, previously bundled as GitHub Advanced Security).

:::danger If a secret is leaked
**Revoke and replace (rotate) it first**, then clean up. Removing a secret from the latest commit doesn't remove it from history, forks or clones.
:::

## Privacy settings

- Keep your email address private and use the `@users.noreply.github.com` address for commits.
- Choose whether contributions to private repositories appear on your profile.
- **Audit logs** let organization owners see who did what.

## In the next section

The GitHub community and open source.
