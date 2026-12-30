export const cleanupTools = [
  {
    name: "Lovable",
    src: "lovable",
    check: "Check which parts of your Lovable preview use real data and which still use examples.",
  },
  {
    name: "Cursor",
    src: "cursor",
    check: "Start from a fresh checkout and confirm the app runs without local editor settings.",
  },
  {
    name: "Codex",
    src: "codex-color",
    check:
      "Run the checks from the Codex task in your release environment and review any files outside the requested change.",
  },
  {
    name: "Claude Code",
    src: "claude-code",
    check:
      "Review the latest change set alongside the tests Claude Code ran. List any steps that still need a person.",
  },
  {
    name: "Replit",
    src: "replit-color",
    check:
      "Restart the published app and confirm that saved changes survive outside the development workspace.",
  },
  {
    name: "Windsurf",
    src: "windsurf",
    check:
      "Start with a clean copy and confirm the app builds without commands or settings saved only in Windsurf.",
  },
  {
    name: "Bolt",
    src: "bolt",
    check: "Build the exported project outside the preview and check its environment settings.",
  },
  {
    name: "v0",
    src: "v0",
    check:
      "Follow a form submission from the v0 interface to storage, then reload to confirm it persisted.",
  },
  {
    name: "GitHub Copilot",
    src: "githubcopilot",
    check:
      "Review generated helpers against the existing library and test both callers before combining them.",
  },
  {
    name: "Gemini CLI",
    src: "geminicli-color",
    check:
      "Repeat the Gemini CLI task’s test steps with a fresh account to catch assumptions about existing data.",
  },
  {
    name: "OpenCode",
    src: "opencode",
    check: "Reproduce the agent’s changes from a clean checkout and review the diff with your tests.",
  },
  {
    name: "Base44",
    src: "base44",
    check:
      "Try the Base44 app as two users with different roles. Confirm each sees only the records intended for them.",
  },
  {
    name: "Kiro",
    src: "kiro-color",
    check:
      "Match each Kiro acceptance criterion to a repeatable check, including a failed submission and recovery.",
  },
  {
    name: "Cline",
    src: "cline",
    check:
      "Review any packages Cline added and confirm a clean install uses the same versions as your development copy.",
  },
  {
    name: "Antigravity",
    src: "antigravity-color",
    check:
      "Repeat the browser steps from the Antigravity walkthrough on a phone and check what happens on a slow connection.",
  },
];

export const cleanupToolNames = cleanupTools.map(({ name }) => name);

const toolPattern = cleanupToolNames
  .map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  .join("|");
export const cleanupTerms = new RegExp(
  String.raw`\b(${toolPattern}|vibe[ -]?cod\w*|ai[ -](built|generated))\b`,
  "i"
);
