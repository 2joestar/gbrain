/**
 * gbrain system-audit — full codebase audit + Opus 4.8 upgrade plan.
 *
 * Collects:
 *   - Model references (file:line for every LLM model ID)
 *   - Feature flags (every enabled:false across autonomy/routing/learning layers)
 *   - Dependency versions (package.json)
 *   - Tech debt markers (TODO/FIXME/HACK/XXX per file)
 *   - Brain health stats
 *
 * Feeds the complete report to Claude Opus 4.8 (extra-high effort by default)
 * and returns a structured upgrade plan.
 *
 * Usage:
 *   gbrain system-audit
 *   gbrain system-audit --effort max --output ~/brain/audits/2026-06-audit.md
 *   gbrain system-audit --corpus-only      # print raw audit data, skip Opus
 */

import { readFileSync, existsSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import type { BrainEngine } from '../core/engine.ts';
import { advisorUpgrade, type EffortLevel } from '../core/reasoning.ts';

const REPO_ROOT = resolve(import.meta.dir, '..', '..');

function parseFlag(args: string[], flag: string): string | undefined {
  const i = args.indexOf(flag);
  return i >= 0 && i + 1 < args.length ? args[i + 1] : undefined;
}

function hasFlag(args: string[], flag: string): boolean {
  return args.includes(flag);
}

export async function runSystemAudit(engine: BrainEngine, args: string[]): Promise<void> {
  const effort = (parseFlag(args, '--effort') ?? 'extra-high') as EffortLevel;
  const outputPath = parseFlag(args, '--output') ?? null;
  const corpusOnly = hasFlag(args, '--corpus-only');

  console.log('[system-audit] collecting audit data...');
  const sections: string[] = [];

  sections.push(await scanModelReferences());
  sections.push(await scanFeatureFlags());
  sections.push(await scanDependencies());
  sections.push(await scanTechDebt());
  sections.push(await scanBrainStats(engine));
  sections.push(await scanSkillHealth());

  const auditReport = sections.join('\n\n---\n\n');

  if (corpusOnly) {
    process.stdout.write(auditReport + '\n');
    return;
  }

  console.log(`[system-audit] reasoning with Opus 4.8 at effort=${effort}...`);
  const result = await advisorUpgrade(auditReport, { effort });

  const output = [
    '# GBrain System Audit',
    `Date: ${new Date().toISOString()}`,
    `Model: ${result.model} | Effort: ${result.effort}`,
    `Tokens: ${result.input_tokens} in / ${result.output_tokens} out`,
    '',
    result.analysis,
    '',
    '---',
    '',
    '## Raw Audit Data',
    '',
    auditReport,
  ].join('\n');

  if (outputPath) {
    writeFileSync(resolve(outputPath), output, 'utf-8');
    console.log(`[system-audit] report written to ${outputPath}`);
  } else {
    process.stdout.write(output + '\n');
  }
}

async function scanModelReferences(): Promise<string> {
  const { execSync } = await import('child_process');
  const lines = ['## Model References\n'];
  lines.push('Every LLM model ID referenced in source code:\n');
  try {
    const grep = execSync(
      `grep -rn --include="*.ts" --include="*.py" --include="*.yml" --include="*.yaml" ` +
      `"claude-\\|gpt-\\|gemini-\\|deepseek-\\|llama\\|qwen\\|kimi" ` +
      `"${REPO_ROOT}/src" "${REPO_ROOT}/routing" "${REPO_ROOT}/skills" ` +
      `"${REPO_ROOT}/autonomy" "${REPO_ROOT}/coordination" "${REPO_ROOT}/learning" ` +
      `"${REPO_ROOT}/optimization" 2>/dev/null | grep -v ".pyc" | grep -v "__pycache__" | head -80`,
      { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] },
    );
    lines.push(grep || '(none found)');
  } catch {
    lines.push('(grep unavailable)');
  }

  lines.push('\nCurrent recommended model tier (2026-06):');
  lines.push('  Deep reasoning/synthesis: claude-opus-4-8');
  lines.push('  Default assistant:        claude-sonnet-4-6');
  lines.push('  Query expansion (fast):   claude-haiku-4-5-20251001  [already current]');
  lines.push('  Contradiction detection:  deepseek/deepseek-v4-pro');
  lines.push('  Cost routing cheap tier:  qwen/qwen3-coder');

  return lines.join('\n');
}

async function scanFeatureFlags(): Promise<string> {
  const lines = ['## Feature Flags\n'];
  lines.push('Modules with enabled=False (features built but not activated):\n');

  const targets: Array<{ path: string; module: string }> = [
    { path: `${REPO_ROOT}/autonomy/autonomy_manager.py`,    module: 'autonomy_manager' },
    { path: `${REPO_ROOT}/routing/cost_router.py`,          module: 'cost_router' },
    { path: `${REPO_ROOT}/coordination/agent_coordinator.py`, module: 'agent_coordinator' },
    { path: `${REPO_ROOT}/learning/strategy_learner.py`,    module: 'strategy_learner' },
    { path: `${REPO_ROOT}/optimization/auto_optimizer.py`,  module: 'auto_optimizer' },
    { path: `${REPO_ROOT}/optimization/performance_memory.py`, module: 'performance_memory' },
  ];

  for (const { path, module } of targets) {
    if (!existsSync(path)) continue;
    try {
      const content = readFileSync(path, 'utf-8');
      const matches = [...content.matchAll(/enabled['":\s=]+(?:False|false)[^\n]*/g)];
      if (matches.length > 0) {
        lines.push(`${module}:`);
        for (const m of matches.slice(0, 3)) {
          lines.push(`  ${m[0].trim()}`);
        }
      }
    } catch {
      // skip unreadable
    }
  }

  lines.push('');
  lines.push('Activation order (recommended):');
  lines.push('  1. cost_router        — immediate cost savings, low risk');
  lines.push('  2. contradiction_detection — improves knowledge quality');
  lines.push('  3. autoresearch        — enables autonomous research loops');
  lines.push('  4. agent_coordinator   — multi-agent coordination');
  lines.push('  5. autonomy_manager    — full supervised autonomy (highest risk, highest reward)');
  lines.push('  6. strategy_learner    — enable after 2 weeks of coordinator data');
  lines.push('  7. auto_optimizer      — enable after performance baseline is established');

  return lines.join('\n');
}

async function scanDependencies(): Promise<string> {
  const lines = ['## Dependencies\n'];
  const pkgPath = `${REPO_ROOT}/package.json`;

  if (existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, 'utf-8'));
      lines.push('### package.json (production)');
      for (const [name, ver] of Object.entries(pkg.dependencies ?? {})) {
        lines.push(`  ${name.padEnd(35)} ${ver}`);
      }
      lines.push('');
      lines.push('### package.json (dev)');
      for (const [name, ver] of Object.entries(pkg.devDependencies ?? {})) {
        lines.push(`  ${name.padEnd(35)} ${ver}`);
      }
      lines.push('');
      lines.push('Key upgrade notes:');
      lines.push('  @anthropic-ai/sdk ^0.30.0  → check for ^0.50+ (extended thinking, Opus 4.8 features)');
      lines.push('  openai ^4.0.0              → check for ^5.x (breaking changes in client API)');
      lines.push('  @electric-sql/pglite ^0.4.4 → check for ^0.6+ (performance improvements)');
    } catch {
      lines.push('(could not parse package.json)');
    }
  }

  return lines.join('\n');
}

async function scanTechDebt(): Promise<string> {
  const { execSync } = await import('child_process');
  const lines = ['## Tech Debt\n'];
  lines.push('Files ranked by TODO/FIXME/HACK/XXX concentration:\n');

  try {
    const counts = execSync(
      `grep -rn --include="*.ts" --include="*.py" -c "TODO\\|FIXME\\|HACK\\|XXX" ` +
      `"${REPO_ROOT}/src" "${REPO_ROOT}/routing" "${REPO_ROOT}/autonomy" ` +
      `"${REPO_ROOT}/coordination" "${REPO_ROOT}/learning" "${REPO_ROOT}/optimization" ` +
      `2>/dev/null | grep -v ":0$" | sort -t: -k2 -rn | head -25`,
      { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] },
    );
    lines.push(counts || '(none found)');
  } catch {
    lines.push('(grep unavailable)');
  }

  return lines.join('\n');
}

async function scanBrainStats(engine: BrainEngine): Promise<string> {
  const lines = ['## Brain Health Stats\n'];
  try {
    const stats = await engine.getStats();
    lines.push(JSON.stringify(stats, null, 2));
  } catch (err) {
    lines.push(`(stats unavailable: ${err instanceof Error ? err.message : String(err)})`);
  }
  return lines.join('\n');
}

async function scanSkillHealth(): Promise<string> {
  const { execSync } = await import('child_process');
  const lines = ['## Skill Health\n'];
  try {
    const result = execSync(
      `cd "${REPO_ROOT}" && bun run src/cli.ts skillpack-check --json 2>&1 | head -60`,
      { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'], timeout: 30_000 },
    );
    lines.push(result);
  } catch {
    // Try plain output if JSON fails
    try {
      const result = execSync(
        `cd "${REPO_ROOT}" && bun run src/cli.ts doctor --fast 2>&1 | head -40`,
        { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'], timeout: 30_000 },
      );
      lines.push(result);
    } catch {
      lines.push('(skill health check unavailable)');
    }
  }
  return lines.join('\n');
}
