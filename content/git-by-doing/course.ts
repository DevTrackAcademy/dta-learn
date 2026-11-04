// Git by Doing: a short free demo course for interactive sessions (course-design.md §8.6).
//
// Registered in content/courses.ts. Each scene's `interactive_id` is an animation
// slug from content/interactives/; scripts/seed.ts resolves it to the id.
// Needs the 20261104000000_interactive_sessions.sql migration.

import type { SeedCourse } from "../courses";

const md = (text: string) => ({ type: "markdown" as const, data: { md: text.trim() } });

export const gitByDoing: SeedCourse = {
  slug: "git-by-doing",
  title: "Git by Doing",
  subtitle: "Learn how Git moves your work by playing with it: stage, commit, merge and the GitHub Flow, all hands-on.",
  description: `A short, hands-on course built from **interactive sessions**. Instead of reading about Git, you move files, predict merges and arrange the GitHub Flow yourself, and see what happens.

**What you'll do**

- Stage exactly the right files and make a clean commit
- Predict when Git fast-forwards and when it makes a merge commit
- Put the GitHub Flow in order

**Prerequisites:** none.`,
  level: "beginner",
  tags: ["git", "github", "interactive"],
  skills: ["Git", "Staging and commits", "Merging", "GitHub Flow"],
  hours: 0.5,
  isFree: true,
  sections: [
    {
      title: "How Git moves your work",
      description: "One interactive session: from your working directory to a merged pull request.",
      items: [
        {
          kind: "session",
          title: "Inside Git: stage, merge, flow",
          summary: "Move files, predict merges and order the GitHub Flow.",
          preview: true,
          minutes: 10,
          settings: { allowSkip: false, completion: "required_scenes", celebrate: true },
          scenes: [
            {
              id: "welcome",
              type: "explain",
              title: "Three places your work lives",
              required: false,
              blocks: [
                md(`
Git keeps your work in **three places**:

1. the **working directory**: the files you edit,
2. the **staging area**: what goes into the next commit,
3. the **repository**: the commits, saved for good.

You'll move work between them yourself. There's no penalty for experimenting; every attempt teaches you something.
`),
              ],
            },
            {
              id: "stage-the-fix",
              type: "interactive",
              title: "Commit only the fix",
              prompt_md: "Get **app.js** and **app.test.js** into the next commit, but keep your scratch notes out of it.",
              interactive_id: "staging-sorter",
              concept: "Staging area",
              complete_on: "complete",
              hints: [
                "Only what's in the **staging area** goes into a commit. Look at what's there before you commit.",
                "The fix and its test belong together; `notes.txt` is yours alone.",
              ],
              takeaway_md: "`git add` chooses what goes into the next commit, so one commit can hold exactly one idea, even when other files have changed too.",
              feedback: {
                correct: { tone: "correct", md: "A focused commit: the fix and its test travel together, and `notes.txt` stayed behind in your working directory. That's what the staging area is for." },
                "nothing-staged": { tone: "incorrect", md: "`git commit` only records what's **staged**. Nothing was staged, so there was nothing to commit.", hint: "Drag files into the staging area first (that's `git add`)." },
                "staged-scratch": { tone: "incorrect", md: "Your scratch notes would end up in the project history for everyone to see. Staging lets you leave a changed file out of a commit.", hint: "Move notes.txt back to the working directory." },
                "missing-test": { tone: "incorrect", md: "The fix is staged but its test isn't. Committing them separately splits one idea into two commits, and the first one has no test.", hint: "app.test.js belongs with app.js." },
                "missing-fix": { tone: "incorrect", md: "The test is staged, but the code it tests isn't. That commit would have a test that fails.", hint: "Stage app.js too." },
              },
            },
            {
              id: "which-command",
              type: "check",
              title: "Quick check",
              concept: "Staging area",
              question: {
                type: "single",
                prompt: "You changed `README.md` and want it in your **next** commit. Which command comes first?",
                options: [
                  { id: "a", text: "`git commit README.md`" },
                  { id: "b", text: "`git add README.md`" },
                  { id: "c", text: "`git push`" },
                  { id: "d", text: "`git stash`" },
                ],
                correct: ["b"],
                explanation: "`git add` stages the change; `git commit` then records everything that's staged.",
              },
              feedback: {
                "opt:b": { tone: "correct", md: "Yes: `git add` puts the change in the staging area, ready for the next commit." },
                "opt:a": { tone: "incorrect", md: "That skips the staging step you just practised. Think about where a change has to be **before** a commit can record it.", hint: "Which command moved files into the staging area?" },
                "opt:c": { tone: "incorrect", md: "`git push` sends commits that already exist to a remote. Your change isn't in a commit yet." },
                "opt:d": { tone: "incorrect", md: "`git stash` puts changes aside **without** committing them, the opposite of what you want here." },
              },
            },
            {
              id: "predict-merge",
              type: "interactive",
              title: "Fast-forward or merge commit?",
              prompt_md: "Predict what `git merge feature` does in each situation, then watch it happen.",
              interactive_id: "ff-or-merge",
              concept: "Merging",
              layout: "split",
              complete_on: "complete",
              hints: [
                "Look at **main** after the split point. Does it have commits that feature doesn't?",
                "If main hasn't moved, Git can just slide the pointer forward. If both moved, Git has to join them.",
              ],
              takeaway_md: "If main hasn't moved since the branch split, Git **fast-forwards** (just moves the pointer). If both branches have new commits, Git creates a **merge commit** with two parents.",
              feedback: {
                correct: { tone: "correct", md: "You read the graph correctly. Whether main has its own new commits decides it." },
                "ff-but-diverged": { tone: "incorrect", md: "main has a commit of its own after the split, so there's no straight line from main to feature. A pointer can't just slide forward over a fork.", hint: "Count main's commits after the split." },
                "merge-but-linear": { tone: "incorrect", md: "main hasn't moved since feature branched off, so feature's commits already sit directly ahead of main. Git only needs to move the pointer.", hint: "Is there anything new on main for Git to combine?" },
              },
            },
            {
              id: "order-flow",
              type: "interactive",
              title: "Put the GitHub Flow in order",
              prompt_md: "Arrange the six steps, then check. Steps in the right place light up.",
              interactive_id: "flow-order",
              concept: "GitHub Flow",
              complete_on: "complete",
              hints: ["Everything starts with a branch.", "A pull request is where review happens, so review comes before merge."],
              takeaway_md: "**Branch → commit → pull request → review → merge → delete the branch.** main stays deployable because changes only reach it after review.",
              feedback: {
                correct: { tone: "correct", md: "That's the GitHub Flow. Every change gets a branch and a review before it reaches main." },
                "branch-not-first": { tone: "incorrect", md: "Work never starts on main in the GitHub Flow. What do you need before you make your first commit?", hint: "Where do your commits go?" },
                "pr-before-commits": { tone: "incorrect", md: "A pull request proposes **commits** you've already made. There's nothing to propose yet." },
                "merge-before-review": { tone: "incorrect", md: "Merging first would put unreviewed code on main. The pull request exists so people can review before the merge.", hint: "Swap review and merge." },
                "delete-too-early": { tone: "incorrect", md: "Delete the branch too early and the pull request loses its commits. A branch is cleaned up once its work is merged." },
                "out-of-order": { tone: "incorrect", md: "Close. Check the steps that didn't light up: what has to happen before each one?" },
              },
            },
          ],
        },
      ],
    },
  ],
};
