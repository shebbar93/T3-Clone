import {
  AGENT_INSTRUCTIONS,
  CODE_WORK_INSTRUCTIONS,
  UI_REFERENCE,
  UI_REFERENCE_MORE,
} from "paseo-plugin-genui/shared/instructions";

export const STORAGE_DIR = "/tmp/t3-genui";
export const MAX_DESCRIPTION_CHARS = 2000;

type Edit = readonly [from: string | RegExp, to: string];

function adapt({
  name,
  text,
  edits,
}: {
  readonly name: string;
  readonly text: string;
  readonly edits: readonly Edit[];
}): string {
  return edits.reduce((current, [from, to]) => {
    const found = from instanceof RegExp ? current.search(from) >= 0 : current.includes(from);
    if (!found)
      throw new Error(
        `genui instructions changed: "${String(from).slice(0, 60)}" is missing from ${name}`,
      );
    return current.replace(from, to);
  }, text);
}

export const unfence = (text: string) =>
  text
    .replace(/```ui\n([\s\S]*?)\n```\n?/g, "$1\n\n")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd();

const STORAGE: Edit = [/\$BB_THREAD_STORAGE/g, STORAGE_DIR];
const THREADS: Edit = [/ · Threads\([^·\n]*/, ""];

const REFERENCE = adapt({
  name: "UI_REFERENCE",
  text: UI_REFERENCE,
  edits: [
    [
      "# Inline UI reference\nThe ```ui language used by the Inline UI section below.",
      "# UI card reference\nThe spec language of the render_ui tool's `spec` argument.",
    ],
    [/\nGames, simulations, custom visuals: write ```app[^\n]*$/, ""],
    [
      /Any other path fails to load: copy the file into \$BB_THREAD_STORAGE first\./,
      `Any other path fails to load: copy the file into ${STORAGE_DIR} first (mkdir -p it).`,
    ],
    THREADS,
    STORAGE,
  ],
});

const REFERENCE_MORE = adapt({
  name: "UI_REFERENCE_MORE",
  text: UI_REFERENCE_MORE,
  edits: [
    ["# Inline UI reference, continued", "# UI card reference, continued"],
    ["Load bb tasks list --json, gh issue list --json", "Load gh issue list --json"],
    ["branch, threads, changes, PR", "branch, changes, PR"],
  ],
});

const CODE_WORK = unfence(
  adapt({
    name: "CODE_WORK_INSTRUCTIONS",
    text: CODE_WORK_INSTRUCTIONS,
    edits: [
      [
        "# Inline UI for code work\nReplies here are read in Paseo, which draws these components;",
        "# UI cards for code work\nThe user reads render_ui cards in T3 Code, which draws these components;",
      ],
      [
        "(save as you run, in the format it reads, to $BB_THREAD_STORAGE or /tmp/opencode; /tmp reports load too)",
        `(save as you run, in the format it reads, to ${STORAGE_DIR}; mkdir -p it first)`,
      ],
      ["; subthreads → Threads()", ""],
      [
        "this project's worktrees and their threads → Environments()",
        "this project's worktrees → Environments()",
      ],
      STORAGE,
    ],
  }),
);

const LEAD = [
  "# Generative UI cards",
  "The render_ui tool shows a spec as a live UI card in this thread, and the user prefers it to markdown. Use it only for the answer to the user, including after a task; never for progress notes, files, commits or PR text.",
  "Call render_ui with the spec and the answer sentence. It checks the spec first: with errors, nothing is shown and the errors come back, so fix them and call again without telling the user. Put one plain sentence that gives the answer in `answer`: it is shown above the card, so do not write it again in the reply and do not restate the card.",
] as const;

const AGENT = unfence(
  adapt({
    name: "AGENT_INSTRUCTIONS",
    text: AGENT_INSTRUCTIONS,
    edits: [
      [/^[\s\S]*?\nWrite ```ui instead of/, `${LEAD.join("\n")}\nUse render_ui instead of`],
      ["read them from Paseo", "read them from the project"],
      ["(Inline UI for code work, above)", "(UI cards for code work, above)"],
      [
        "put it in a ```ui block, even when asked to be brief",
        "use render_ui, even when asked to be brief",
      ],
      [
        "Open the reply with one plain sentence that gives the answer (previews show only text); the UI carries the rest, so never restate it.",
        "The card carries the answer's detail, so never restate it in the reply.",
      ],
      [
        "Before you send a reply: any markdown table, pasted output or list of findings in it becomes ```ui.",
        "Before you reply: any markdown table, pasted output or list of findings in it becomes a render_ui card.",
      ],
      STORAGE,
    ],
  }),
);

const FORBIDDEN: ReadonlyArray<readonly [string, RegExp]> = [
  ["Paseo wording", /paseo/i],
  ["a code fence", /```/],
  ["BB wording", /\bBB\b|\bbb tasks\b/],
  ["the Threads component", /\bThreads\b/],
  ["the storage variable", /BB_THREAD_STORAGE|opencode/],
  ["inline UI wording", /Inline UI/],
];

export function assertClean({
  name,
  text,
}: {
  readonly name: string;
  readonly text: string;
}): string {
  for (const [label, pattern] of FORBIDDEN) {
    const hit = pattern.exec(text);
    if (hit !== null)
      throw new Error(
        `${name} still holds ${label}: "${text.slice(Math.max(0, hit.index - 30), hit.index + 40)}"`,
      );
  }
  return text;
}

export const INSTRUCTIONS = assertClean({
  name: "instructions",
  text: [REFERENCE, REFERENCE_MORE, CODE_WORK, AGENT].join("\n\n"),
});

const SYNTAX = REFERENCE.split("\n").find((line) => line.startsWith("Syntax:"));

if (SYNTAX === undefined) throw new Error("genui instructions changed: the Syntax line is missing");

export const RENDER_DESCRIPTION = assertClean({
  name: "render_ui description",
  text: [
    ...LEAD.slice(1),
    SYNTAX,
    "The component list and examples are in the server instructions; if you do not have them, call ui_reference.",
  ].join("\n"),
});

if (RENDER_DESCRIPTION.length > MAX_DESCRIPTION_CHARS) {
  throw new Error(
    `render_ui description is ${RENDER_DESCRIPTION.length} chars, over ${MAX_DESCRIPTION_CHARS}`,
  );
}
