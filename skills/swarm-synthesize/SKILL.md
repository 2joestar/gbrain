---
name: swarm-synthesize
version: 1.0.0
description: |
  Two-phase research at scale: parallel breadth gathering → Opus 4.8 deep synthesis.
  Phase 1: Fan out N search threads simultaneously (GBrain Minions or Kimi Agent Swarm).
  Phase 2: Feed the full corpus to Claude Opus 4.8 (extra-high effort) for cross-dataset reasoning.
triggers:
  - "research at scale"
  - "swarm research"
  - "deep research"
  - "comprehensive analysis"
  - "analyse everything about"
  - "research all"
  - "synthesize research"
  - "kimi swarm"
  - "parallel research"
tools:
  - search
  - query
  - swarm_research
effort_default: extra-high
---

# Swarm + Synthesize

Two models. Two jobs. Neither alone is enough.

**Phase 1 (Breadth):** Fan out 8–300 parallel searches simultaneously.
**Phase 2 (Depth):** Feed the full corpus to Claude Opus 4.8 — 1M token context, extra-high effort.

The combination produces research that does not exist elsewhere:
agents gathering simultaneously → complete dataset → reasoning model at depth.

## Contract

This skill guarantees:
- Phase 1 produces a complete corpus (structured hits + per-source summaries with citations)
- Phase 2 produces analysis that could only come from reasoning across all sources simultaneously
- Contradictions between sources are surfaced, not averaged away
- Every claim is grounded in specific corpus data
- Hidden patterns (invisible per-source) are identified

## Phase 1: Fan-Out Research

### Option A — GBrain Minions (for brain-native research)

```bash
# Inline (fast, 8 parallel searches):
gbrain swarm-research "TOPIC" --effort extra-high

# With custom dimensions:
gbrain swarm-research --topic "TOPIC" --dimensions "risks,metrics,team,roadmap,competitors"

# Durable background jobs (survives restarts):
gbrain swarm-research --topic "TOPIC" --durable
gbrain jobs work --concurrency 8
```

### Option B — Kimi Agent Swarm (for web research at scale)

Use Kimi Agent Swarm at **kimi.com/agent-swarm** (free, 300 agents, no API key).

**Kimi Prompt Template:**
```
Research [TOPIC] across [N] [protocols/companies/papers/people].
For each one produce:
1. [KEY METRIC] with [TIME PERIOD] change
2. [RISK FACTOR] — three biggest risks
3. [ACTIVITY METRIC] — recent velocity
4. One-paragraph summary with citations for every claim

Output as:
- One structured dataset (CSV, all rows, all columns)
- One report with individual summary pages (cite every data point)

Search across [SOURCE LIST]. Do not summarise what you cannot verify.
```

Then feed the full PDF + CSV output to Opus 4.8:
```bash
cat kimi-output.md | gbrain swarm-research --topic "TOPIC" --corpus-only > corpus.txt
# Or directly: paste corpus into claude.ai with effort=extra-high
```

## Phase 2: Synthesis with Opus 4.8

```bash
# Built-in synthesis (runs automatically with gbrain swarm-research):
gbrain swarm-research "TOPIC" --effort extra-high --output ~/brain/research/TOPIC.md

# Manual synthesis from external corpus:
gbrain swarm-research --topic "TOPIC" --corpus-only > corpus.txt
# Then: claude.ai → paste corpus.txt → use prompt below
```

**Synthesis Prompt:**
```
I am sharing a complete research corpus on [TOPIC] produced by a parallel research agent.
Read the full dataset and all summaries before producing any output.

Produce a structured synthesis:

## TOP SIGNALS
The 3 most actionable findings. Cite the specific data point from the corpus for each.

## CONTRADICTIONS
Any claims that conflict with each other, or findings that undermine the consensus view.
Cite both conflicting sources.

## HIDDEN PATTERNS
Patterns visible only when looking across all sources simultaneously.
Not visible in any individual source.

## MISSED SIGNAL
The single most important finding that most analysts will overlook, and why.

Do not summarise what is already in the corpus.
Produce analysis that could only come from reasoning across all sources simultaneously.
```

## Effort Levels

| Level | Thinking budget | Use when |
|-------|----------------|----------|
| `high` | 10K tokens | Standard brain query synthesis |
| `extra-high` | 32K tokens | Multi-source research (default) |
| `max` | 80K tokens | Highest-stakes decisions, full audits |

## Workflow Variants

### Variant 1: DeFi / Crypto Sector Research
```bash
gbrain swarm-research "DeFi lending protocols" \
  --dimensions "TVL trajectory,token unlocks,developer activity,narrative risks,governance" \
  --effort extra-high
```

### Variant 2: Competitive Market Analysis
```bash
gbrain swarm-research "AI coding tools" \
  --dimensions "market position,revenue,product velocity,user sentiment,moat,roadmap" \
  --effort extra-high
```

### Variant 3: Internal Knowledge Synthesis
```bash
gbrain swarm-research "YC portfolio" \
  --dimensions "founders,traction,markets,risks,notable alumni" \
  --effort high
```

## Anti-Patterns

- Running synthesis before the corpus is complete (partial input = partial insight)
- Using `low` or `medium` effort for multi-source synthesis (use `extra-high` minimum)
- Summarizing the corpus instead of reasoning across it
- Not checking the Contradictions section — averaged-away conflict loses signal
- Trusting patterns visible in individual sources (swarm finds cross-source patterns)
