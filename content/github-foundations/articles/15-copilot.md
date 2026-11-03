**GitHub Copilot** is GitHub's AI assistant for writing code. It suggests code, answers questions, and can work on tasks for you. You are still responsible for reviewing everything it produces before it's merged.

## What Copilot does

| Capability | What it means |
| --- | --- |
| **Code completions** | Suggestions as you type, from a single line to whole functions. Press Tab to accept |
| **Copilot Chat** | Ask questions in your IDE, on github.com and in GitHub Mobile, such as "explain this code", "write tests for this" or "why is this failing?" |
| **Agent mode** (in the IDE) | Give it a task; it plans, edits multiple files, runs commands and repeats until the task is done, with you approving along the way |
| **Copilot coding agent** | Assign an **issue** to Copilot on GitHub; it works in the background in its own environment and opens a **pull request** for you to review |
| **Code review** | Ask Copilot to review a pull request and leave suggestions |
| **Multi-model support** | Choose between AI models from different providers for chat and agent tasks |

Copilot works in popular editors such as VS Code, Visual Studio and JetBrains IDEs, as well as on github.com, in GitHub Mobile and on the command line.

:::warning You are still the reviewer
Copilot's suggestions can contain bugs, security issues or outdated code. Review AI-generated code as carefully as you would review code from a teammate.
:::

## Plans: individuals vs organizations

The exam asks you to **distinguish** between the plans:

| Plan | For | Key points |
| --- | --- | --- |
| **Copilot Free** | Individuals trying it out | Limited monthly completions and chat |
| **Copilot Pro / Pro+** | Individual developers | Unlimited completions and more premium-model usage; Pro+ has the highest allowance |
| **Copilot Business** | Organizations | Central **license management**, **policy controls** (for example, which features and models are allowed), **content exclusion** and audit logs; your code isn't used to train models |
| **Copilot Enterprise** | Enterprises on GitHub Enterprise Cloud | Everything in Business, plus enterprise-level features and customisation across the whole enterprise |

:::info How policies apply
In companies, **enterprise owners** can set Copilot policies that apply to every organization. **Organization owners** manage who gets a seat and which features are enabled. Individual users can't override organization policies.
:::

:::tip Plans change often
Prices and limits change frequently. For the exam, focus on **who each plan is for**, and remember that Business and Enterprise add **central management and policies**. Check GitHub's Copilot plans page for current details.
:::

## Tips for better results

- Write a clear **comment** describing what you want before the function.
- Keep relevant files **open**: Copilot uses them as context.
- Use meaningful names. `calculateInvoiceTotal` gets better suggestions than `doStuff2`.
- In chat, be specific: "Write pytest tests for `parse_date`, including invalid input" works better than "write tests".

## In the next article

Codespaces and github.dev: two ways to work on code without installing anything, and how they differ.
