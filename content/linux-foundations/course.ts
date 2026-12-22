// Linux Foundations: course seed for DevTrackAcademy Learn.
//
// Registered in content/courses.ts. Articles and quizzes are read straight from the
// build pack (content/Linux-Foundations-build-pack/0N-*.md, see ./load-pack.ts), so
// edit them there. Labs are labs/linux-*, labs/bash-* and labs/oncall-disk-hog;
// animations are content/interactives/{fs-path-explorer, file-ops-sim, stream-plumbing,
// pipeline-builder, permission-bits, process-signals, find-filter, bash-stepper}.

import type { SeedCourse, SeedItem } from "../courses";
import { packArticle, packQuiz } from "./load-pack";

function quiz(title: string, summary: string, file: string): SeedItem {
  return { kind: "quiz", title, summary, minutes: 5, ...packQuiz(file) };
}

export const linuxFoundations: SeedCourse = {
  slug: "linux-foundations",
  title: "Linux Foundations",
  subtitle: "Learn the Linux command line in a real terminal, right in your browser.",
  description: `Learn to work confidently in a **real Linux terminal**, right in your browser. No installs, no VMs, nothing to break.

Every section pairs a short video and article with a hands-on lab that checks your work automatically, then a quick quiz. You finish with an on-call capstone that's graded on our servers.

**What you'll do**

- Move around the Linux filesystem and understand absolute vs relative paths
- Create, copy, move, rename and delete files and folders, and edit files with \`nano\`
- Combine commands with redirection (\`>\`, \`>>\`, \`2>\`) and pipes (\`|\`)
- Answer questions about data with \`grep\`, \`sort\`, \`uniq\`, \`cut\` and \`wc\`
- Read and fix file permissions with \`chmod\`, \`chown\` and \`sudo\`
- Start, find and stop processes, and control your \`PATH\`
- Find, archive and restore files with \`find\` and \`tar\`
- Write your first Bash scripts with variables, arguments, loops and conditions

**Prerequisites:** none. You need a desktop browser (Chrome, Edge or Firefox). Labs don't run on phones.

**Certificate:** complete every required item to earn a verifiable certificate.`,
  level: "beginner",
  tags: ["linux", "bash", "cli", "terminal"],
  skills: [
    "Linux command line",
    "Filesystem navigation",
    "File management",
    "Redirection and pipes",
    "Text processing",
    "File permissions",
    "Process management",
    "Bash scripting",
  ],
  hours: 6,
  isFree: false,
  pricePaise: 49900,
  sections: [
    // ───────────────────────────────── 1
    {
      title: "Meet the shell",
      description: "Open a terminal, read the prompt, and move around the filesystem.",
      items: [
        { kind: "article", title: "What is the shell?", summary: "Terminals, shells, prompts and the anatomy of a command.", preview: true, minutes: 12, blocks: packArticle("01-meet-the-shell.md") },
        { kind: "lab", title: "Lab: Tour the filesystem", summary: "Navigate with pwd, ls and cd, and find a hidden file.", lab: "linux-shell-tour", minutes: 15 },
        quiz("Quiz: Paths and navigation", "5 questions on paths, cd and ls.", "01-meet-the-shell.md"),
      ],
    },
    // ───────────────────────────────── 2
    {
      title: "Files and folders",
      description: "Make, copy, move, rename and delete files and folders.",
      items: [
        { kind: "article", title: "Create, copy, move, delete", summary: "Managing files from the command line, plus editing with nano.", minutes: 12, blocks: packArticle("02-files-and-folders.md") },
        { kind: "lab", title: "Lab: Tidy up a messy folder", summary: "Build a project structure and clean up a folder.", lab: "linux-files", minutes: 20 },
        quiz("Quiz: Managing files", "5 questions on cp, mv, rm and mkdir.", "02-files-and-folders.md"),
      ],
    },
    // ───────────────────────────────── 3
    {
      title: "Redirection and pipes",
      description: "Send output where you want it, and chain commands together.",
      items: [
        { kind: "article", title: "Streams, redirection and pipes", summary: "stdin, stdout, stderr, >, >>, 2> and |.", minutes: 12, blocks: packArticle("03-redirection-and-pipes.md") },
        { kind: "lab", title: "Lab: Plumbing practice", summary: "Save, append, capture errors and chain commands.", lab: "linux-pipes", minutes: 15 },
        quiz("Quiz: Redirection", "5 questions on >, >>, 2> and pipes.", "03-redirection-and-pipes.md"),
      ],
    },
    // ───────────────────────────────── 4
    {
      title: "Text processing",
      description: "Answer real questions from text files with small, composable tools.",
      items: [
        { kind: "article", title: "Slicing text with grep, sort, uniq and cut", summary: "Turn raw text into answers with small tools.", minutes: 14, blocks: packArticle("04-text-processing.md") },
        { kind: "lab", title: "Lab: Shop orders report", summary: "Answer business questions from a CSV.", lab: "linux-text-tools", minutes: 20 },
        { kind: "lab", title: "Lab: Log detective", summary: "Your own seeded log files, graded on the server.", lab: "log-detective", minutes: 20 },
        quiz("Quiz: Text tools", "5 questions on grep, sort, uniq and cut.", "04-text-processing.md"),
      ],
    },
    // ───────────────────────────────── 5
    {
      title: "Permissions and users",
      description: "Read and change who can read, write and run your files.",
      items: [
        { kind: "article", title: "Who can do what: permissions", summary: "Read rwx, convert to octal, and use chmod, chown and sudo.", minutes: 14, blocks: packArticle("05-permissions.md") },
        { kind: "lab", title: "Lab: Fix the permissions", summary: "Make a script runnable and lock down secrets.", lab: "linux-permissions", minutes: 20 },
        quiz("Quiz: Permissions", "5 questions on modes, octal and sudo.", "05-permissions.md"),
      ],
    },
    // ───────────────────────────────── 6
    {
      title: "Processes and environment",
      description: "See what's running, stop it, and control how the shell finds programs.",
      items: [
        { kind: "article", title: "Processes, signals and PATH", summary: "What's running, how to stop it, and how the shell finds commands.", minutes: 14, blocks: packArticle("06-processes-and-environment.md") },
        { kind: "lab", title: "Lab: Process control", summary: "Run a background job, stop it, and add a tool to PATH.", lab: "linux-processes", minutes: 20 },
        quiz("Quiz: Processes and PATH", "5 questions on ps, kill, export and PATH.", "06-processes-and-environment.md"),
      ],
    },
    // ───────────────────────────────── 7
    {
      title: "Find, archive, install",
      description: "Find files by name and size, pack them into archives, and learn how software gets installed.",
      items: [
        { kind: "article", title: "Finding, packing and installing", summary: "find, du, tar, and how apt works.", minutes: 12, blocks: packArticle("07-find-and-archive.md") },
        { kind: "lab", title: "Lab: Back it up", summary: "Find big files, archive reports and restore them.", lab: "linux-find-archive", minutes: 20 },
        quiz("Quiz: Find and tar", "5 questions on find, tar, du and apt.", "07-find-and-archive.md"),
      ],
    },
    // ───────────────────────────────── 8
    {
      title: "Bash scripting basics",
      description: "Turn commands you'd type into reusable scripts.",
      items: [
        { kind: "article", title: "Your first Bash scripts", summary: "Shebangs, variables, arguments, if, for and exit codes.", minutes: 16, blocks: packArticle("08-bash-scripting.md") },
        { kind: "lab", title: "Lab: Write three scripts", summary: "greet.sh, count.sh and check-file.sh.", lab: "bash-first-scripts", minutes: 25 },
        quiz("Quiz: Bash basics", "5 questions on variables, loops and exit codes.", "08-bash-scripting.md"),
      ],
    },
    // ───────────────────────────────── 9
    {
      title: "Capstone: on-call shift",
      description: "Put it all together on a simulated on-call shift.",
      items: [
        { kind: "article", title: "Your on-call shift", summary: "The brief for the two capstone tasks.", minutes: 6, blocks: packArticle("09-capstone.md") },
        { kind: "lab", title: "Capstone: Find the disk hog", summary: "A seeded, server-verified investigation.", lab: "oncall-disk-hog", minutes: 20 },
        { kind: "lab", title: "Capstone: Log summary script", summary: "A Bash script graded on hidden tests on the server.", lab: "bash-log-summary", minutes: 30 },
      ],
    },
  ],
};
