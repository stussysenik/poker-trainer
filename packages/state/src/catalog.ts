import type { AgentCatalog, AgentMachineDoc } from './agent';
import { AGENT_SCHEMA_VERSION } from './agent';
import { MACHINE_REGISTRY } from './registry';

/**
 * The five implicit state machines in the product, made explicit.
 *
 * Each entry names the state that used to be a flag, the states that replaced
 * it, and the guarantee the machine now provides. The catalog is the contract
 * between design, engineering and an agent reading the codebase.
 */

export const MACHINE_CATALOG: readonly AgentMachineDoc[] = [
  {
    id: 'boot',
    title: 'Boot and first-run gate',
    summary:
      'Hydrates the local store, then decides between onboarding, the trainer, or an explicit retry screen.',
    replaced: '`isLoading`, `hasOnboarded`, `error` — three booleans that could all be false at once.',
    states: ['loading', 'onboarding', 'ready', 'degraded'],
    events: ['HYDRATED', 'HYDRATION_FAILED', 'ONBOARDING_DONE', 'SKIP_ONBOARDING', 'RETRY'],
    guarantees: [
      'No data screen mounts before hydration finishes.',
      'A failed read offers retry, never a blank trainer.',
      'Onboarding cannot be re-entered once dismissed.',
    ],
  },
  {
    id: 'drill',
    title: 'Drill session',
    summary:
      'One question at a time: idle, asking, reveal, summary. Answers score once, in one state.',
    replaced: '`isAnswered` + `isCorrect` + `selected` + `hasNext`, with double-scoring on a fast double tap.',
    states: ['idle', 'asking', 'reveal', 'summary'],
    events: ['START', 'ANSWER', 'NEXT', 'RESTART'],
    guarantees: [
      'A second ANSWER in reveal is ignored, so a double tap cannot score twice.',
      'NEXT does nothing until an answer is locked.',
      'The summary is unreachable before the last question.',
      'Every drill is generated from a seed, so a session is reproducible.',
    ],
  },
  {
    id: 'lesson',
    title: 'Lesson player with visit history',
    summary:
      'A stepper over authored steps, a reference sheet that resumes where it left off, and back that returns the last step actually seen.',
    replaced: '`step` index alone, which sent back to step n-1 even when the reader had skipped around.',
    states: ['closed', 'studying', 'studying.step', 'studying.reference', 'complete'],
    events: ['START', 'NEXT', 'BACK', 'OPEN_REFERENCE', 'CLOSE_REFERENCE', 'RESTART', 'CLOSE'],
    guarantees: [
      'Back returns the previously visited step, not the numerically previous one.',
      'Closing the reference sheet resumes the exact step it was opened from (deep history).',
      'Back at the first step is a no-op rather than a blank player.',
    ],
  },
  {
    id: 'oddsLab',
    title: 'Odds lab card entry',
    summary:
      'Placing cards, rejecting a duplicate without losing the selection, sampling equity, showing a result that belongs to the visible cards.',
    replaced: '`board[]`, `hero[]`, `isCalculating`, `result` with no rule tying the result to the cards.',
    states: ['editing', 'editing.placing', 'editing.rejected', 'calculating', 'result', 'error'],
    events: ['FOCUS', 'PICK', 'CLEAR', 'CALCULATE', 'RESET', 'SET_MODE'],
    guarantees: [
      'A card cannot occupy two slots; duplicates are rejected with feedback, not silently ignored.',
      'Editing any card while a result is visible returns to editing and clears the stale number.',
      'The measured villain is the one on the table when the mode is exact cards.',
      'Calculate before two hero cards exist is not a valid transition.',
      'A failed simulation keeps the cards so nothing is retyped.',
    ],
  },
  {
    id: 'command',
    title: 'Command palette',
    summary: 'Closed, open (browsing or searching), executing. Keyboard-first, one selection at a time.',
    replaced: '`isOpen` + `query` + `selectedIndex` in three components that each owned half the keyboard.',
    states: ['closed', 'open', 'open.browsing', 'open.searching', 'executing'],
    events: ['OPEN', 'CLOSE', 'CHANGE', 'MOVE', 'RUN'],
    guarantees: [
      'Selection is clamped to the result count; it never points at a missing row.',
      'A command runs once: executing is a state, and input is ignored while it commits.',
      'Closing clears the query, so reopening is a fresh palette.',
    ],
  },
  {
    id: 'rangeExplorer',
    title: 'Range explorer',
    summary: 'Browsing a preset grid or inspecting one hand class, with position and action as one context.',
    replaced: 'Four independent pieces of screen state, letting the header percentage disagree with the grid.',
    states: ['browsing', 'inspecting'],
    events: ['SET_POSITION', 'SET_SCENARIO', 'INSPECT', 'BLUR', 'PIN', 'UNPIN'],
    guarantees: [
      'Changing position or scenario clears the inspected hand, so no cell is selected in a range it does not belong to.',
      'The summary percentage and the grid are computed from the same preset.',
    ],
  },
];

export function getAgentCatalog(): AgentCatalog {
  return { schemaVersion: AGENT_SCHEMA_VERSION, machines: MACHINE_CATALOG };
}

export function catalogFor(id: string): AgentMachineDoc | undefined {
  return MACHINE_CATALOG.find((machine) => machine.id === id);
}

/** Markdown for docs/state-machines.md. Generated, never hand-edited. */
export function renderCatalogMarkdown(): string {
  const lines: string[] = [
    '# State machines',
    '',
    '<!-- Generated by packages/state/src/catalog.test.ts. Do not edit by hand. -->',
    '',
    `${MACHINE_CATALOG.length} machines, ${AGENT_SCHEMA_VERSION} schema version. Every entry is drift-tested against its implementation.`,
    '',
    '| Machine | States | Events |',
    '| --- | --- | --- |',
    ...MACHINE_CATALOG.map(
      (machine) => `| \`${machine.id}\` | ${machine.states.map((state) => `\`${state}\``).join(' · ')} | ${machine.events.join(', ')} |`,
    ),
    '',
  ];

  for (const machine of MACHINE_CATALOG) {
    lines.push(`## ${machine.id} — ${machine.title}`, '', machine.summary, '', `**Replaces:** ${machine.replaced}`, '', '**Guarantees**', '');
    for (const guarantee of machine.guarantees) lines.push(`- ${guarantee}`);
    lines.push('', '**States**', '');
    for (const state of machine.states) lines.push(`- \`${machine.id}.${state}\``);
    lines.push('', '**Events**', '');
    for (const event of machine.events) lines.push(`- \`${event}\``);
    lines.push('');
  }

  lines.push('## Inspection', '', '`GET /api/session` (web) and the in-app inspector expose the same JSON:', '', '```json', JSON.stringify(getAgentCatalog(), null, 2).slice(0, 600) + '\n...', '```', '');
  lines.push('Live state is available in the app at **/inspector**, and through `getSessionState()` in `@poker/state`.', '');
  return lines.join('\n');
}

/** Registry keys, exported for the drift test. */
export const REGISTERED_IDS = Object.keys(MACHINE_REGISTRY).sort();
