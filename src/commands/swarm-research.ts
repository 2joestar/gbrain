/**
 * gbrain swarm-research — parallel breadth gathering → Opus 4.8 deep synthesis.
 *
 * Usage:
 *   gbrain swarm-research "DeFi lending protocols" [options]
 *   gbrain swarm-research --topic "AI coding tools" --subtopics 10 --effort extra-high
 *   gbrain swarm-research --topic "..." --dimensions "risks,metrics,team,roadmap"
 *
 * Options:
 *   --topic <text>           Research topic (or pass as positional arg)
 *   --subtopics <N>          Number of parallel search dimensions (default: 8)
 *   --dimensions <csv>       Comma-separated custom dimensions (overrides --subtopics)
 *   --limit <N>              Results per subtopic (default: 10)
 *   --effort <level>         Opus 4.8 effort: low|medium|high|extra-high|max (default: extra-high)
 *   --output <path>          Write synthesis report to file
 *   --corpus-only            Print corpus, skip Opus 4.8 synthesis
 *   --durable                Submit as Minion jobs instead of inline search
 */

import { writeFileSync } from 'fs';
import { resolve } from 'path';
import type { BrainEngine } from '../core/engine.ts';
import {
  runSwarmSearch,
  submitSwarmJobs,
  generateSlices,
  DEFAULT_DIMENSIONS,
  type SwarmSlice,
} from '../core/swarm.ts';
import { synthesizeResearch, type EffortLevel } from '../core/reasoning.ts';

function parseFlag(args: string[], flag: string): string | undefined {
  const i = args.indexOf(flag);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : undefined;
}

function hasFlag(args: string[], flag: string): boolean {
  return args.includes(flag);
}

export async function runSwarmResearch(engine: BrainEngine, args: string[]): Promise<void> {
  // Topic: --topic flag or first positional arg
  const topic = parseFlag(args, '--topic')
    ?? args.find(a => !a.startsWith('-'));

  if (!topic) {
    console.error(`Usage: gbrain swarm-research <topic> [options]

Options:
  --topic <text>         Research topic
  --subtopics <N>        Number of parallel search dimensions (default: 8)
  --dimensions <csv>     Custom dimensions, comma-separated
  --limit <N>            Results per subtopic (default: 10)
  --effort <level>       low|medium|high|extra-high|max (default: extra-high)
  --output <path>        Write report to file
  --corpus-only          Print corpus only, skip Opus 4.8
  --durable              Submit as Minion jobs (background)`);
    process.exit(1);
  }

  const nSubtopics = parseInt(parseFlag(args, '--subtopics') ?? '8', 10);
  const limit = parseInt(parseFlag(args, '--limit') ?? '10', 10);
  const effort = (parseFlag(args, '--effort') ?? 'extra-high') as EffortLevel;
  const outputPath = parseFlag(args, '--output') ?? null;
  const corpusOnly = hasFlag(args, '--corpus-only');
  const durable = hasFlag(args, '--durable');

  // Build slices
  let slices: SwarmSlice[];
  const dimensionsArg = parseFlag(args, '--dimensions');
  if (dimensionsArg) {
    const dims = dimensionsArg.split(',').map(d => d.trim()).filter(Boolean);
    slices = generateSlices(topic, dims);
  } else {
    slices = generateSlices(topic, DEFAULT_DIMENSIONS.slice(0, nSubtopics));
  }

  if (durable) {
    const { job_ids } = await submitSwarmJobs(engine, topic, slices);
    console.log(`Submitted ${job_ids.length} Minion jobs: [${job_ids.join(', ')}]`);
    console.log(`Run: gbrain jobs work --concurrency ${slices.length}`);
    return;
  }

  console.log(`[swarm-research] fanning out ${slices.length} parallel searches on: "${topic}"`);
  const corpus = await runSwarmSearch(engine, topic, slices, limit);

  console.log(
    `[swarm-research] collected ${corpus.total_hits} hits across ${corpus.slices.length} subtopics in ${corpus.elapsed_ms}ms`,
  );

  if (corpusOnly) {
    process.stdout.write(corpus.corpus_text + '\n');
    return;
  }

  console.log(`[swarm-research] synthesizing with Opus 4.8 at effort=${effort}...`);
  const result = await synthesizeResearch(corpus.corpus_text, topic, { effort });

  const report = [
    `# Swarm Research: ${topic}`,
    `Date: ${new Date().toISOString()}`,
    `Model: ${result.model} | Effort: ${result.effort}`,
    `Corpus: ${corpus.slices.length} subtopics, ${corpus.total_hits} hits`,
    `Tokens: ${result.input_tokens} in / ${result.output_tokens} out`,
    '',
    result.analysis,
  ].join('\n');

  if (outputPath) {
    writeFileSync(resolve(outputPath), report, 'utf-8');
    console.log(`[swarm-research] report written to ${outputPath}`);
  } else {
    process.stdout.write(report + '\n');
  }
}
