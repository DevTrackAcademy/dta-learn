Gists, wikis and GitHub Pages are three different ways to share content on GitHub. The exam often asks which one to use in a given situation.

## Gists: share a snippet

A **gist** is a quick way to share a code snippet, a single file, or a few files.

- **Public** gists can be found in search. **Secret** gists are **unlisted**, not private: anyone with the URL can see them.
- Every gist **is a Git repository**: it has history and can be cloned and forked.
- Gists can be embedded in web pages and commented on.

Use a gist for: a useful shell script, a config snippet, or an error message you want to share.

:::warning Secret ≠ private
Never put passwords in a secret gist. "Secret" only means it isn't listed in search. Anyone with the link can read it.
:::

## Wikis: document a project

Each repository can have a **wiki**: a set of Markdown pages for longer documentation such as guides, FAQs and design notes.

- Enable it in **Settings → Features → Wikis**.
- You can limit editing to collaborators, or allow anyone with access to edit.
- A wiki is its own Git repository (`<repo>.wiki.git`), so you can clone and edit it locally.
- Wikis on public repos are public.

Use a wiki for: documentation that's longer than a README but doesn't need its own website.

## GitHub Pages: publish a website

**GitHub Pages** hosts a **static website** (HTML, CSS, JavaScript) directly from a repository. You don't need a server.

| Site type | URL | How many |
| --- | --- | --- |
| **User or organization site** | `https://<username>.github.io` from a repo named `<username>.github.io` | One per account |
| **Project site** | `https://<username>.github.io/<repo>` | One per repository |

- Publish from a **branch** (its root or `/docs` folder) or with a **GitHub Actions** workflow.
- Supports **Jekyll** (a static site generator), **custom domains** and **HTTPS**.
- Pages is for **static** sites only: no server-side code and no databases.
- Pages is available for public repos on GitHub Free. Publishing from private repos needs a paid plan, and the published site is public unless your enterprise uses access-controlled Pages.

:::info Static means static
Pages can't run server-side code such as PHP, Python or Node. JavaScript that runs in the browser works fine. If you need a backend, use a different hosting service.
:::

## Which one should you use?

| You want to… | Use |
| --- | --- |
| Share a short script with a colleague | **Gist** |
| Write many pages of documentation for your project | **Wiki** |
| Publish a portfolio or documentation website at a URL | **GitHub Pages** |
| Explain what the repo is, on its front page | **README** |

## Bonus lab

In the optional lab, you'll build a two-page static website of the kind you'd publish with GitHub Pages: a heading section, a projects page, navigation links and a dark-mode toggle.
