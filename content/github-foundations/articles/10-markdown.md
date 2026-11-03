Almost every text box on GitHub supports **Markdown**: READMEs, issues, pull requests, comments, discussions, wikis and gists. Markdown is a simple way to format text using plain characters.

## The basics

```markdown
# Heading 1
## Heading 2
**bold**, *italic*, ~~strikethrough~~, `inline code`
[a link](https://github.com)
![alt text for an image](screenshot.png)
> a quote

- a bullet
1. a numbered item
```

## GitHub Flavored Markdown (GFM)

GitHub adds extra features on top of standard Markdown. These often appear on the exam:

| Feature | Syntax | Result |
| --- | --- | --- |
| **Task list** | `- [ ] Write tests` / `- [x] Write code` | Clickable checkboxes, with progress shown on issues |
| **Table** | `\| A \| B \|` rows plus a `\| --- \| --- \|` divider | A formatted table |
| **Fenced code with highlighting** | three backticks plus a language, e.g. `python` | Syntax-highlighted code |
| **@mention** | `@octocat` or `@octo-org/core-team` | Notifies that person or team |
| **Issue / PR reference** | `#42`, or `octo-org/repo#42` across repos | Automatic link |
| **Commit reference** | A commit SHA | Automatic link |
| **Emoji** | `:tada:` `:rocket:` | 🎉 🚀 |
| **Alerts** | `> [!NOTE]`, `> [!TIP]`, `> [!WARNING]` | Coloured callout boxes |
| **Footnotes** | `text[^1]` then `[^1]: note` | Footnotes |
| **Diagrams** | a fenced block with language `mermaid` | Flowcharts and other diagrams |

A task list in an issue:

```markdown
## Release checklist
- [x] Write the code
- [ ] Write the tests
- [ ] Update the documentation
```

A table:

```markdown
| Feature  | Status      |
| -------- | ----------- |
| Login    | Done        |
| Search   | In progress |
```

:::tip Preview before posting
Every GitHub comment box has a **Preview** tab. Use it to check your formatting before you post.
:::

## Markdown for clear communication

The exam treats Markdown as a **communication** skill. Good issues and pull requests use:

- **Headings** to separate sections such as "What happened", "Expected" and "Steps to reproduce".
- **Code blocks** for error messages and logs, instead of screenshots of text.
- **Task lists** to break work into trackable steps.
- **Mentions** to involve the right people, and **references** (`#42`) to link related work.

:::info Saved replies
If you often type the same response (for example, "Thanks! Could you add steps to reproduce?"), save it as a **saved reply** in your account settings and insert it from any comment box. Section 8 covers this.
:::

## In the next lab

You'll write a README using GitHub Flavored Markdown (a task list, a table and a code block), and add a LICENSE, community health files, issue and PR templates, a CODEOWNERS file and a GitHub Actions workflow.
