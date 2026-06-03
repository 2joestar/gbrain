/**
 * Swarm research orchestrator — fan out N searches in parallel,
 * aggregate results, return a corpus ready for Opus 4.8 synthesis.
 *
 * Mirrors the Kimi Agent Swarm pattern (breadth-first at scale) using
 * GBrain's native hybrid search and Minions job queue.
 *
 * Two modes:
 *   - Inline: Promise.all() — fast, no DB jobs, results immediately
 *   - Durable: submitSwarmJobs() — Minion-backed, survives restarts
 */

import type { BrainEngine } from './engine.ts';
import { MinionQueue } from './minions/queue.ts';
import { hybridSearch } from './search/hybrid.ts';
import type { SearchResult } from './types.ts';

export interface SwarmSlice {
  subtopic: string;
  query: string;
}

export interface SwarmHit {
  id: string;
  title: string;
  snippet: string;
  score: number;
}

export interface SwarmResult {
  subtopic: string;
  query: string;
  hits: SwarmHit[];
  elapsed_ms: number;
  error?: string;
}

export interface SwarmCorpus {
  topic: string;
  slices: SwarmResult[];
  total_hits: number;
  elapsed_ms: number;
  /** Formatted corpus text ready to paste into Opus 4.8. */
  corpus_text: string;
}

/**
 * Fan out parallel searches across N subtopics and aggregate into a corpus.
 * All searches run concurrently — 10 subtopics take the same wall time as 1.
 */
export async function runSwarmSearch(
  engine: BrainEngine,
  topic: string,
  slices: SwarmSlice[],
  limit = 10,
): Promise<SwarmCorpus> {
  const t0 = Date.now();

  const results = await Promise.all(
    slices.map(async (slice): Promise<SwarmResult> => {
      const st = Date.now();
      try {
        const raw: SearchResult[] = await hybridSearch(engine, slice.query, { limit });
        const hits: SwarmHit[] = raw.map(r => ({
          id: r.slug,
          title: r.title ?? r.slug,
          snippet: (r.chunk_text ?? '').slice(0, 600),
          score: r.score ?? 0,
        }));
        return { subtopic: slice.subtopic, query: slice.query, hits, elapsed_ms: Date.now() - st };
      } catch (err) {
        return {
          subtopic: slice.subtopic,
          query: slice.query,
          hits: [],
          elapsed_ms: Date.now() - st,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    }),
  );

  const total_hits = results.reduce((n, r) => n + r.hits.length, 0);

  return {
    topic,
    slices: results,
    total_hits,
    elapsed_ms: Date.now() - t0,
    corpus_text: buildCorpusText(topic, results),
  };
}

/**
 * Build a formatted corpus text from swarm results.
 * This is what you feed to Claude Opus 4.8.
 */
function buildCorpusText(topic: string, results: SwarmResult[]): string {
  const lines: string[] = [
    `# Research Corpus: ${topic}`,
    `Generated: ${new Date().toISOString()}`,
    `Subtopics searched: ${results.length}`,
    `Total sources found: ${results.reduce((n, r) => n + r.hits.length, 0)}`,
    '',
  ];

  for (const slice of results) {
    lines.push(`## Subtopic: ${slice.subtopic}`);
    lines.push(`Query: "${slice.query}" | Results: ${slice.hits.length} | Time: ${slice.elapsed_ms}ms`);
    if (slice.error) lines.push(`Error: ${slice.error}`);
    lines.push('');
    for (const hit of slice.hits) {
      lines.push(`### ${hit.title}`);
      lines.push(`Source: ${hit.id} | Relevance: ${hit.score.toFixed(3)}`);
      lines.push('');
      lines.push(hit.snippet);
      lines.push('');
    }
  }

  return lines.join('\n');
}

/**
 * Generate swarm slices from a topic by decomposing it into N subtopics.
 * Simple heuristic: append dimension keywords to the base topic.
 */
export function generateSlices(topic: string, dimensions: string[]): SwarmSlice[] {
  return dimensions.map(dim => ({
    subtopic: dim,
    query: `${topic} ${dim}`,
  }));
}

/**
 * Default research dimensions for a general topic.
 * Override with --dimensions for domain-specific research.
 */
export const DEFAULT_DIMENSIONS = [
  'overview and background',
  'key people and contributors',
  'technical architecture',
  'current status and metrics',
  'risks and concerns',
  'recent developments',
  'comparisons and alternatives',
  'future outlook',
];

/**
 * Submit swarm slices as durable Minion jobs for background execution.
 * Returns job IDs — worker picks them up via `gbrain jobs work`.
 */
export async function submitSwarmJobs(
  engine: BrainEngine,
  topic: string,
  slices: SwarmSlice[],
): Promise<{ topic: string; job_ids: number[] }> {
  const queue = new MinionQueue(engine);
  await queue.ensureSchema();

  const job_ids: number[] = [];
  for (const slice of slices) {
    const job = await queue.add(
      'swarm-search',
      { topic, subtopic: slice.subtopic, query: slice.query },
      { queue: 'research' },
    );
    job_ids.push(job.id);
  }

  return { topic, job_ids };
}
