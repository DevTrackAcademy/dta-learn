Security and administration make up 10–15% of the exam. This article covers how to secure your account and how GitHub controls who can do what in repositories and organizations.

## Securing your account

| Method | Notes |
| --- | --- |
| **Two-factor authentication (2FA)** | Password + a second factor. GitHub requires 2FA for accounts that contribute code |
| **Authenticator app (TOTP)** | The most common second factor |
| **Security keys** | Physical keys (for example, USB) |
| **GitHub Mobile** | Approve sign-ins from the app |
| **SMS** | Available in some regions; the weakest option |
| **Passkeys** | Passwordless sign-in using your device (fingerprint, face, PIN). Phishing-resistant, and they satisfy 2FA |
| **Recovery codes** | Store them somewhere safe. They let you sign in if you lose your other factors |

Organizations can **require 2FA** for all members; members who don't enable it are removed.

## Repository roles

Organization-owned repositories have five **base roles**, from least to most access:

| Role | Can… | Typical person |
| --- | --- | --- |
| **Read** | View and clone, open issues and comment | Stakeholders, readers |
| **Triage** | Manage issues and PRs (labels, assign, close) **without write access** | Community managers |
| **Write** | Push to the repo, merge PRs | Contributors |
| **Maintain** | Manage the repo **without** sensitive or destructive settings | Project leads |
| **Admin** | Everything, including security settings and deleting the repo | Repository owners |

Repositories owned by a personal account are simpler: there's the **owner**, plus **collaborators** who get write access.

:::tip Least privilege
Give people the **lowest role that lets them do their job**. If someone only needs to label and close issues, give them **Triage**, not Write.
:::

## Organization roles

| Role | Responsibility |
| --- | --- |
| **Owner** | Full control of the organization |
| **Member** | Default role; access comes from base permissions and teams |
| **Moderator** | Can block users and moderate discussions |
| **Billing manager** | Billing only |
| **Security manager** | Manages security alerts and settings across all repos |
| **Outside collaborator** | **Not a member**; has access to specific repos only (for example, contractors) |

**Teams** group members (for example, `@octo-org/frontend`). Give a team a role on a repository instead of managing people one by one. Teams can be nested, and you can @mention them.

## Enterprise Managed Users (EMUs)

With **Enterprise Managed Users**, the company's **identity provider** (such as Microsoft Entra ID or Okta) **creates and controls** the GitHub accounts:

- Usernames, profiles and access come from the identity provider.
- Managed users **can't** create public content or collaborate outside the enterprise.
- When someone leaves the company, their account is removed automatically.

In a regular enterprise account, by contrast, employees use **their own personal accounts** and are added to organizations.

:::warning Exam trap
"The company needs full control over user accounts, which are created and removed by its identity provider." → **Enterprise Managed Users**.
:::

## Organization-wide Copilot policies

Enterprise and organization owners decide **who gets Copilot seats** and **which features and models are allowed**. Policies set at the enterprise level apply to every organization in the enterprise.

## In the next article

Protecting the code itself: visibility, branch protection, rulesets and GitHub's security features.
