**GitHub Actions** is GitHub's built-in automation platform. It runs tasks automatically when something happens in your repository, such as a push or a new pull request.

::video[GitHub Actions: Your First Workflow](https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/github-foundations/videos/6c5d06b5-v8-github-actions-first-workflow.mp4)

## What it's used for

- **CI (continuous integration)**: build and test the code on every push and pull request.
- **CD (continuous deployment)**: deploy automatically when `main` changes.
- **Automation**: label new issues, welcome first-time contributors, close stale issues, publish releases, build GitHub Pages sites.

## Key terms

| Term | Meaning |
| --- | --- |
| **Workflow** | An automated process, defined in a YAML file in `.github/workflows/` |
| **Event** | What starts the workflow: `push`, `pull_request`, `schedule`, `workflow_dispatch` (manual button), `issues`, `release`… |
| **Job** | A set of steps that run on one runner. Jobs run **in parallel** by default (`needs:` makes them run in order) |
| **Step** | A single shell command (`run:`) or an action (`uses:`) |
| **Action** | A reusable building block, such as `actions/checkout`. Thousands are available on the **GitHub Marketplace** |
| **Runner** | The machine that runs a job. **GitHub-hosted** (Ubuntu, Windows, macOS) or **self-hosted** (your own machine) |

## A complete workflow

```yaml
# .github/workflows/ci.yml
name: CI

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4          # get the code
      - uses: actions/setup-node@v4        # install Node
        with:
          node-version: 20
      - run: npm ci                        # install dependencies
      - run: npm test                      # run tests
```

This means: *"On every push and pull request, start an Ubuntu machine, check out the code, install Node, install the dependencies, and run the tests."*

:::warning It must be in .github/workflows/
GitHub only runs workflow files stored in `.github/workflows/`. A YAML file anywhere else is ignored.
:::

## Where you see results

- The **Actions** tab lists every workflow run, with logs for each step.
- Pull requests show **checks** (✅ or ❌) above the merge button.
- With branch protection, you can **require** checks to pass before merging (Section 9).

## Secrets and variables

Never put API keys or passwords in a workflow file. Store them in **Settings → Secrets and variables → Actions** and use them like `${{ secrets.DEPLOY_TOKEN }}`. Secret values are hidden (masked) in logs.

## Cost

Actions is **free for public repositories** on GitHub-hosted runners. Private repositories get a monthly allowance of free minutes depending on the plan, and then pay for extra usage. Self-hosted runners don't use GitHub-hosted minutes.

:::tip Starter workflows
The Actions tab suggests ready-made workflows for your project's language. You can pick one and commit it to get a working CI setup quickly.
:::

## Summary

You already added a workflow file in the repository files lab. This article explained what each line does. Next: GitHub Copilot.
