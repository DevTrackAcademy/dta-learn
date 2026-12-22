**GitHub Projects** helps you plan and track work. It organises your issues and pull requests into tables, boards and timelines so everyone can see the status of the work.

::video[Building a GitHub Project](https://devtrack-learn-content.s3.ap-south-1.amazonaws.com/public/courses/github-foundations/videos/863c1db8-v10-building-a-github-project.mp4)

## What a project is

A **project** is a flexible planning tool, similar to a spreadsheet combined with a kanban board, that's **connected to your issues and pull requests**. If you change an issue's status in the project, it updates everywhere; if you close the issue, the project reflects it.

- Owned by a **user** or an **organization**, and can include items from **multiple repositories**.
- Items can be **issues**, **pull requests** or **draft issues** (quick notes you can convert to real issues later).

## Layouts

| Layout | Looks like | Best for |
| --- | --- | --- |
| **Table** | A spreadsheet | Sorting, filtering and editing many items |
| **Board** | Kanban columns (Todo / In Progress / Done) | Tracking daily progress |
| **Roadmap** | A timeline | Planning across weeks and months, using date or iteration fields |

You can save multiple **views** of the same project, each with its own layout, filters, grouping and sorting. For example: "My items" (board), "Bugs by priority" (table), "Q4 roadmap".

## Custom fields

Add fields to track extra information: **single select** (Priority: P0/P1/P2), **number** (Estimate), **date**, **text**, and **iteration** (for example, two-week sprints with start dates and breaks).

## Labels, milestones and assignees

These are set on the **issues** themselves and appear in projects:

| Tool | Answers | Example |
| --- | --- | --- |
| **Labels** | "What type of work is this?" | `bug`, `enhancement`, `good first issue` |
| **Milestones** | "Which release or deadline does it belong to?" | `v2.0`, due 1 Dec, 60% complete |
| **Assignees** | "Who's working on it?" | `@octocat` |

## Automation with workflows

Projects have **built-in workflows**, for example:

- When an item is **added**, set Status to *Todo*.
- When an issue or PR is **closed** or **merged**, set Status to *Done*.
- **Auto-add** new issues from a repository that match a filter (for example, `label:bug`).
- **Auto-archive** items that have been done for a while.

For more advanced automation, use **GitHub Actions** and the API.

## Insights

**Project insights** are charts built from your project data, such as **burn-up** charts over time, or bar charts like "items per assignee" or "open bugs by priority". They help you spot bottlenecks and report progress.

:::info Saved replies
**Saved replies** are reusable comment snippets stored on your personal account (**Settings → Saved replies**). You can insert one from the comment toolbar in any issue or PR. Together with labels and assignees, they make triaging issues faster.
:::

:::warning Projects vs Projects (classic)
Older documentation mentions **Projects (classic)**, a simpler board-only version that has been retired. The exam focuses on the current **Projects** with table, board and roadmap layouts.
:::

## Try it yourself

In your own GitHub account: create a project from your profile's **Projects** tab, add a few draft issues, add a Status and a Priority field, switch between the table and board layouts, and turn on the "item closed → Done" workflow.
