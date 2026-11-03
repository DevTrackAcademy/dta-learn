Building software involves a lot of communication: reporting bugs, planning work and answering questions. GitHub provides issues, discussions and notifications for this.

## Issues: track work

An **issue** tracks a bug, feature request, task or question. Each issue has:

- a **title** and a Markdown **description**
- **assignees**: who is working on it
- **labels**: categories like `bug`, `enhancement`, `documentation`, `good first issue`, `help wanted`
- a **milestone**: a group of issues with a due date (for example, "v2.0")
- **Projects**: which project boards it appears on
- **Development**: linked branches and pull requests
- **sub-issues** to break large work into smaller pieces

Issues can be **closed as completed** or **closed as not planned**. They can also be **locked** (to stop further comments), **pinned** to the top of the repo, **transferred** to another repo, and **converted to a discussion**.

:::tip good first issue
The `good first issue` label tells newcomers where to start. GitHub highlights these issues to people looking for projects to contribute to.
:::

## Issue templates and forms

Files in `.github/ISSUE_TEMPLATE/` give people a structured starting point:

- **Templates** (`.md`) pre-fill the description.
- **Issue forms** (`.yml`) show real form fields: dropdowns, checkboxes and required inputs.
- `config.yml` can turn off blank issues and link to other places (for example, "Questions? Use Discussions").

## Filtering and searching

The issue list has a search bar that supports filters:

```text
is:issue is:open label:bug assignee:@me
is:pr is:open review-requested:@me
is:issue no:assignee milestone:"v2.0"
```

## Discussions: talk about work

**GitHub Discussions** is a forum built into a repository (or an organization). Use it for conversations that aren't specific tasks:

| Use an **issue** when… | Use a **discussion** when… |
| --- | --- |
| There's a clear task or bug to close | It's a question, idea, announcement or open-ended conversation |
| Someone will own and finish it | Many people will contribute over time |

Discussions have **categories** (Announcements, Q&A, Ideas, Show and tell, Polls…). In **Q&A** categories, a reply can be **marked as the answer**. Discussions must be **enabled** in repository settings. An issue can be converted into a discussion, and a discussion into an issue.

## Notifications

You get notified when you're **participating** (you're mentioned, assigned, you commented, or your review is requested) or when you're **watching** the repository.

**Watch settings** for each repository:

| Setting | You get notified for |
| --- | --- |
| **Participating and @mentions** (default) | Only threads you're involved in |
| **All Activity** | Everything in the repository |
| **Ignore** | Nothing, not even mentions |
| **Custom** | Events you choose: issues, PRs, releases, discussions, security alerts |

You can also **subscribe** or **unsubscribe** to a single thread, and choose delivery by **web**, **email** and **GitHub Mobile**.

The **notifications inbox** (github.com/notifications) lets you filter (by reason, repo, `is:unread`), **mark as done**, **save** for later, and unsubscribe.

:::warning Exam trap
**Starring** a repo does **not** subscribe you to notifications. Stars are bookmarks. **Watching** controls notifications.
:::

## In the next article

Pull requests and code review, the main way people collaborate on GitHub.
