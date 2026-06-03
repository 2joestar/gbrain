---
name: system-audit
version: 1.0.0
description: |
  Full audit of GBrain and connected projects → Opus 4.8 structured upgrade plan.
  Scans: model versions, disabled feature flags, dependency staleness,
  tech debt hotspots, brain health stats, skill pack validity.
  Feeds the complete audit to Claude Opus 4.8 (extra-high effort) for prioritised recommendations.
triggers:
  - "audit my system"
  - "audit gbrain"
  - "system audit"
  - "upgrade plan"
  - "what needs upgrading"
  - "check for outdated models"
  - "find tech debt"
  - "health check full"
  - "what should I upgrade"
  - "model audit"
  - "feature flag audit"
mutating: false
effort: extra-high
---

# System Audit

> Run monthly, or before any major upgrade cycle. ~2 minutes end-to-end.

## Contract

This skill guarantees:
- Every outdated model reference identified with `file:line` precision
- Every disabled feature flag listed with its unlock condition
- Every dependency version checked and upgrade path noted
- Tech debt ranked by file-level concentration
- Output is a structured upgrade plan with effort estimates (S/M/L)
- All findings grounded in the actual codebase

## Running the Audit

```bash
# Full audit with Opus 4.8 at extra-high effort (recommended):
gbrain system-audit

# Write report to dated file:
gbrain system-audit --effort extra-high --output ~/brain/audits/$(date +%Y-%m-%d)-audit.md

# Max effort for highest-stakes audit:
gbrain system-audit --effort max

# Print raw audit data only, skip Opus 4.8:
gbrain system-audit --corpus-only
```

## What Gets Audited

### 1. Model References
Scans all `.ts`, `.py`, `.yml` files for model IDs.

**Current recommended model tier (2026-06):**
| Task | Model | Replaces |
|------|-------|----------|
| Deep reasoning / synthesis | `claude-opus-4-8` | claude-opus-4, claude-opus-4-7 |
| Default assistant | `claude-sonnet-4-6` | claude-sonnet-4, claude-sonnet-3-7 |
| Query expansion (fast) | `claude-haiku-4-5-20251001` | already current |
| Contradiction detection | `deepseek/deepseek-v4-pro` | deepseek-v3.2 |
| Cost routing cheap tier | `qwen/qwen3-coder` | already current |
| Parallel web research | Kimi Agent Swarm (kimi.com/agent-swarm) | manual browsing |

### 2. Feature Flags
Scans `autonomy/`, `coordination/`, `routing/`, `learning/`, `optimization/` for `enabled=False`.

**Known disabled features and activation order:**
| Priority | Module | What enabling unlocks |
|----------|--------|-----------------------|
| 1 | `cost_router` | Automatic cost-aware model escalation — saves money |
| 2 | `contradiction_detection` | Knowledge quality improvement |
| 3 | `autoresearch` | Autonomous research loops |
| 4 | `agent_coordinator` | Multi-agent task coordination |
| 5 | `autonomy_manager` | Full supervised autonomy (bounded) |
| 6 | `strategy_learner` | Pattern learning from past runs |
| 7 | `auto_optimizer` | Performance auto-tuning |

### 3. Dependencies
Checks `package.json` for all pinned versions.
Key packages to watch:
- `@anthropic-ai/sdk` — must be current for Opus 4.8 extended thinking
- `@electric-sql/pglite` — performance improvements in recent versions
- `openai` — embedding API changes

### 4. Tech Debt
Counts `TODO/FIXME/HACK/XXX` per file. Ranks by concentration.
Identifies files that are both high-debt AND on critical code paths.

### 5. Brain Health
Runs `engine.getStats()` — page/chunk/embed counts, coverage metrics.
Surfaces: missing embeddings, orphan pages, low link coverage.

### 6. Skill Health
Runs `gbrain skillpack-check` — finds skills missing SKILL.md, tests,
or RESOLVER.md registration.

## Output Format

```markdown
# GBrain System Audit
Date: YYYY-MM-DD
Model: claude-opus-4-8 | Effort: extra-high

## CRITICAL UPGRADES
[file:line, what to change, why, effort estimate S/M/L]

## MODEL UPGRADES
[current model → recommended, impact of change]

## FEATURE FLAG ACTIVATIONS
[flags, activation order, what each unlocks]

## DEPENDENCY UPGRADES
[package, current, target, breaking changes]

## TECH DEBT HOTSPOTS
[files ranked by marker count]

## QUICK WINS
[< 30 min changes, high leverage]
```

## Post-Audit Workflow

1. Save report: `~/brain/audits/YYYY-MM-DD-system-audit.md`
2. For each Critical Upgrade: create a Minion job
   ```bash
   gbrain jobs submit upgrade --params '{"task":"upgrade anthropic sdk","priority":1}'
   ```
3. Enable feature flags in priority order (test each before the next)
4. Re-run audit after major changes to verify progress

## Scheduling (Continuous Health)

```bash
# Weekly audit via Minions:
gbrain jobs submit system-audit --params '{"effort":"high"}' --queue maintenance
gbrain jobs work --concurrency 1 --queue maintenance
```
