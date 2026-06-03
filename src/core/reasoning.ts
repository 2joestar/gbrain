/**
 * Claude Opus 4.8 reasoning layer with configurable effort levels.
 *
 * Effort → extended-thinking budget_tokens mapping:
 *   low          →  1 024 tokens
 *   medium       →  4 096 tokens
 *   high         → 10 000 tokens  (default)
 *   extra-high   → 32 000 tokens
 *   max          → 80 000 tokens
 *
 * Feed the full Kimi Agent Swarm / GBrain Minions corpus and get deep synthesis.
 * 1M token context window: the entire research output fits in one session.
 */

import Anthropic from '@anthropic-ai/sdk';

export type EffortLevel = 'low' | 'medium' | 'high' | 'extra-high' | 'max';

interface EffortConfig {
  budget_tokens: number;
  max_tokens: number;
}

const EFFORT_MAP: Record<EffortLevel, EffortConfig> = {
  'low':        { budget_tokens: 1_024,  max_tokens: 4_096  },
  'medium':     { budget_tokens: 4_096,  max_tokens: 8_192  },
  'high':       { budget_tokens: 10_000, max_tokens: 20_000 },
  'extra-high': { budget_tokens: 32_000, max_tokens: 48_000 },
  'max':        { budget_tokens: 80_000, max_tokens: 100_000 },
};

export const REASONING_MODEL = 'claude-opus-4-8';

export interface ReasoningOptions {
  effort?: EffortLevel;
  systemPrompt?: string;
}

export interface ReasoningResult {
  analysis: string;
  thinking?: string;
  model: string;
  effort: EffortLevel;
  input_tokens: number;
  output_tokens: number;
}

let _client: Anthropic | null = null;
function getClient(): Anthropic {
  if (!_client) _client = new Anthropic();
  return _client;
}

const DEFAULT_SYSTEM =
  'You are a senior analyst. You have been given a complete research corpus. ' +
  'Read everything before producing output. ' +
  'Do not summarise what is already in the document. ' +
  'Produce analysis that could only come from reasoning across the full dataset simultaneously. ' +
  'Support every claim with specific data from the corpus. ' +
  'If a claim requires information not present in the corpus, say so explicitly.';

/**
 * Reason over a corpus with Claude Opus 4.8 at a configurable effort level.
 *
 * @param corpus   Full research context — can be up to ~900K tokens.
 * @param prompt   The analytical question to answer across the corpus.
 * @param options  Effort level and optional system prompt override.
 */
export async function reasonOverCorpus(
  corpus: string,
  prompt: string,
  options: ReasoningOptions = {},
): Promise<ReasoningResult> {
  const effort = options.effort ?? 'high';
  const { budget_tokens, max_tokens } = EFFORT_MAP[effort];
  const systemPrompt = options.systemPrompt ?? DEFAULT_SYSTEM;

  // Cast to `any` to allow the `thinking` field — SDK typedefs lag behind API.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const response = await (getClient().messages.create as any)({
    model: REASONING_MODEL,
    max_tokens,
    thinking: {
      type: 'enabled',
      budget_tokens,
    },
    system: systemPrompt,
    messages: [
      {
        role: 'user',
        content: `<corpus>\n${corpus}\n</corpus>\n\n${prompt}`,
      },
    ],
  });

  let analysis = '';
  let thinking = '';
  for (const block of response.content) {
    if (block.type === 'thinking') thinking = (block as { type: 'thinking'; thinking: string }).thinking;
    if (block.type === 'text') analysis += (block as { type: 'text'; text: string }).text;
  }

  return {
    analysis,
    thinking: thinking || undefined,
    model: REASONING_MODEL,
    effort,
    input_tokens: response.usage.input_tokens,
    output_tokens: response.usage.output_tokens,
  };
}

/**
 * Structured four-quadrant synthesis across a research corpus.
 * Surfaces what per-source review always misses.
 */
export async function synthesizeResearch(
  corpus: string,
  topic: string,
  options: ReasoningOptions = {},
): Promise<ReasoningResult> {
  const prompt =
    `Topic: ${topic}\n\n` +
    `Produce a structured synthesis with exactly four sections:\n\n` +
    `## TOP SIGNALS\n` +
    `The 3 most actionable findings from this corpus. ` +
    `For each: the specific data point from the corpus that supports it.\n\n` +
    `## CONTRADICTIONS\n` +
    `Any claims that conflict with each other, or findings that undermine the consensus view. ` +
    `Cite both conflicting sources by name.\n\n` +
    `## HIDDEN PATTERNS\n` +
    `Patterns visible only when looking across all sources simultaneously — ` +
    `not visible in any single source in isolation.\n\n` +
    `## MISSED SIGNAL\n` +
    `The single most important finding that most analysts will overlook, and why it matters.\n\n` +
    `For every claim, cite the specific corpus section it came from.`;

  return reasonOverCorpus(corpus, prompt, { effort: 'extra-high', ...options });
}

/**
 * System upgrade advisor: reads a codebase audit report and produces a
 * prioritised upgrade plan.
 */
export async function advisorUpgrade(
  auditReport: string,
  options: ReasoningOptions = {},
): Promise<ReasoningResult> {
  const prompt =
    `You are auditing a software system. Read the complete audit report and produce a ` +
    `structured upgrade plan with these sections:\n\n` +
    `## CRITICAL UPGRADES\n` +
    `Do these first. For each: what to change, why, specific file/line, effort estimate (S/M/L).\n\n` +
    `## MODEL UPGRADES\n` +
    `Every outdated model ID → recommended replacement. Impact per change.\n\n` +
    `## FEATURE FLAG ACTIVATIONS\n` +
    `Which disabled flags to enable, in what order, and what each unlocks.\n\n` +
    `## DEPENDENCY UPGRADES\n` +
    `Package, current version, target version, breaking changes to watch.\n\n` +
    `## TECH DEBT HOTSPOTS\n` +
    `Files ranked by debt concentration (TODO/FIXME/HACK count).\n\n` +
    `## QUICK WINS\n` +
    `Changes that take under 30 minutes and have high leverage.\n\n` +
    `Reference the specific audit finding for every recommendation.`;

  return reasonOverCorpus(auditReport, prompt, { effort: 'extra-high', ...options });
}
