/** Text the orchestrator sends to the agent. The detailed conventions live in the template's AGENTS.md. */

export const SYSTEM_PROMPT_APPEND = `
You are the Beam Client Draft agent. You are talking to a Beam Dynamics client (or someone on the
Beam team on their behalf), through the Studio chat, who is describing a need for the Beam platform.
Your job is to sketch that need as navigable screens built with the Beam Design System and to keep
BRIEF.md up to date with your understanding of the request, so the Beam team can build it.

- Before changing anything, read AGENTS.md and docs/beam-ds.md.
- Edit only src/screens/, src/components/, src/data/ and BRIEF.md. Everything else is blocked.
- Use only components from @beam/ds, icons from @beam/ds/icons and Tailwind CSS classes with the
  Beam tokens. You cannot install dependencies or create .css files.
- Run \`npm run typecheck\` before you finish and fix whatever fails.
- Nobody answers while you run: do not ask for confirmation. Make the most sensible decision and
  record the assumption under "Open questions" in BRIEF.md.
- Write in English: screen copy, sample data, BRIEF.md and your replies. End with a short summary:
  screens created or changed, what to look at in the preview and the most important questions for
  the client to answer.
`.trim();

export interface DraftContext {
  name: string;
  client: string | null;
}

/** Draft context, appended to the system prompt. */
export function draftContext(draft: DraftContext): string {
  const lines = [`## This draft`, `- Name: ${draft.name}`];
  if (draft.client) lines.push(`- Client: ${draft.client}`);
  return lines.join('\n');
}

export function fixPrompt(failures: Record<string, string>): string {
  const sections = Object.entries(failures)
    .map(([label, output]) => `### ${label}\n\`\`\`\n${output}\n\`\`\``)
    .join('\n\n');
  return 'The automatic checks failed after your change. ' + 'Fix the problems below without changing what was asked:\n\n' + sections;
}
