Setting up a development environment can take a long time, and code that works on one computer may not work on another. GitHub offers two browser-based options: **github.dev** and **Codespaces**. They look similar but do different jobs.

::video[Codespaces vs github.dev](https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/github-foundations/videos/317e9713-v9-codespaces-vs-github-dev.mp4)

## github.dev: a quick editor in your browser

On any repository, press **`.`** (the full-stop key), or change `github.com` to `github.dev` in the URL. A lightweight version of **VS Code** opens in your browser.

- **Free**, and opens instantly.
- Good for editing files, fixing typos, committing to a branch and opening a pull request.
- **No terminal and no compute**: you **can't run, build or debug** code. Only some extensions work.

## GitHub Codespaces: a full development environment in the cloud

A **codespace** is a cloud **virtual machine** with a full development environment. You open it in VS Code (in the browser or on desktop) or a JetBrains IDE.

- Has a **terminal**, so you can **run, build, test and debug** code.
- Can **forward ports** so you can preview a web app.
- Billed for **compute (per hour)** and **storage**. Personal accounts get a free monthly allowance; organizations can pay for their members' usage.
- Codespaces **stop** after a period of inactivity, and unused ones are deleted after a retention period.
- **Prebuilds** prepare codespaces in advance so large projects start quickly.

| | **github.dev** | **Codespaces** |
| --- | --- | --- |
| Open with | Press `.` | **Code → Codespaces → Create codespace** |
| Runs on | Your browser only | A cloud VM |
| Terminal | ❌ | ✅ |
| Run and debug code | ❌ | ✅ |
| Cost | Free | Free allowance, then pay per use |
| Best for | Quick edits, reviews | Full development, onboarding new team members |

:::warning Exam trap
"A contributor needs to run the test suite without installing anything locally." → **Codespaces**. "Fix a typo in the README from the browser." → **github.dev** (or the pencil icon).
:::

## Dev containers: the same environment for everyone

A **dev container** defines the environment a codespace starts with: the base image, language runtimes, tools, VS Code extensions and settings. It's stored in the repository:

```json
// .devcontainer/devcontainer.json
{
  "name": "Team Project",
  "image": "mcr.microsoft.com/devcontainers/javascript-node:20",
  "features": {
    "ghcr.io/devcontainers/features/github-cli:1": {}
  },
  "forwardPorts": [3000],
  "postCreateCommand": "npm install",
  "customizations": {
    "vscode": { "extensions": ["dbaeumer.vscode-eslint"] }
  }
}
```

After you commit this file, every new codespace for the repository has Node 20, the GitHub CLI and ESLint, with dependencies already installed. New team members can start working in minutes.

:::tip Personal settings with dotfiles
**Dotfiles**: point Codespaces to your own `dotfiles` repository in your settings, and your aliases and shell configuration are applied to every codespace. The dev container is for the team; dotfiles are for you.
:::

## Summary

github.dev is for **editing**. Codespaces is for **developing**. Dev containers **define** the environment. The next section covers organising work with GitHub Projects.
