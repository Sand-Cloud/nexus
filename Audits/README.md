# Nexus Audit Suite — README
**For:** Claude Code (and any engineer extending this project)  
**Written by:** the user's audit team  
**Last updated:** 2026-03-30

---

## What This Folder Is

This folder contains six independent audits of the Nexus plugin spec. They were written before any code was produced, by specialists reviewing the spec from different angles. Their purpose is to prevent the most common failure modes of personal productivity tools before they are built in — not to catch them in production.

**Read this README before starting any implementation session.** It tells you which audit documents are relevant to what you are building and how to use them.

---

## What an Audit Is Not

These audits do **not** change the original spec. Every note in every audit is additive — a suggestion that an engineer can choose to implement, skip, or defer. The original spec (`nexus-spec.md`) remains the source of truth for what Nexus does. The audits are the source of truth for *how well* it should do it and *what happens when it doesn't*.

If an audit note conflicts with the spec, the spec wins unless the user explicitly decides otherwise.

---

## The Audit Documents

### `audit-00-psychological.md` — Psychological / ADHD Audit
**Reviewer role:** Clinical Psychologist, ADHD & Motivation Systems  
**Read this when:** Building any user-facing feature — modals, forms, feedback states, the points system, the milestone system, anything the user sees or interacts with.  
**Most critical notes:** Capture draft preservation, start/stop timer for reading logs, one-at-a-time inbox mode, immediate point feedback toast, zero guilt nudges.

---

### `audit-01-information-architecture.md` — Information Architecture Audit
**Reviewer role:** Information Architect / Knowledge Systems Designer  
**Read this when:** Building anything that touches the folder structure, note types, the Inbox Promote flow, or YAML frontmatter.  
**Most critical notes:** "When in doubt, Concept" rule enforced in UI, split Promote into type-first two-step flow, deferred promotion ("Later") action, `type:` frontmatter on all created notes.

---

### `audit-02-failure-modes.md` — Failure Modes Audit
**Reviewer role:** Systems Reliability Engineer / UX Failure Analyst  
**Read this when:** Writing any file I/O, implementing the points system, writing any Cowork script, or implementing the Private folder exclusion.  
**Most critical notes:** Toast fires on confirmed write (not modal close), atomic `points.json` writes, `cowork-status.md` heartbeat, Private folder canary file, automated exclusion test in CI.

---

### `audit-03-onboarding.md` — Onboarding Audit
**Reviewer role:** Behavioral Designer / ADHD Onboarding Specialist  
**Read this when:** Deciding what is visible on first launch, implementing progressive feature reveals, writing tooltip copy, designing empty states, or implementing the Cowork setup flow.  
**Most critical notes:** Progressive feature reveal schedule tied to usage milestones (not time), first capture welcome modal, pre-built starter habits, Cowork setup deferred to week 2.

---

### `audit-04-cowork-prompt-quality.md` — Cowork Prompt Quality Audit
**Reviewer role:** Prompt Engineer / LLM Systems Designer  
**Read this when:** Writing or modifying any of the three Cowork cron job scripts. Also read this before setting temperature parameters on any API call in this project.  
**Most critical notes:** Full prompt templates for all three scripts (auto-linker, challenge injector, weekly digest), two-pass quality gate for auto-linker and challenge injector, `SKIP` signal convention, prompt versioning.

---

### `audit-05-mobile.md` — Mobile Audit
**Reviewer role:** Mobile UX Engineer / Accessibility Analyst  
**Read this when:** Implementing the capture modal, the Inbox view, the reading log, the quick log, any touch interaction, or any animation.  
**Most critical notes:** Floating action button (FAB) for capture on mobile, swipe gestures for Inbox actions, 44×44pt minimum touch targets, one-handed reading log layout, software keyboard + modal reflow.

---

### `audit-06-performance.md` — Performance Audit
**Reviewer role:** Performance Engineer / Systems Optimizer  
**Read this when:** Implementing plugin startup, the Inbox view, the random note button, the auto-linker, the knowledge graph, or `points.json` read/write.  
**Most critical notes:** `NexusFileIndex` in-memory cache, virtual scrolling in Inbox, TF-IDF pre-filter for auto-linker, graph layout caching, synthetic large-vault test suite.

---

## How to Use These Audits in a Claude Code Session

### Starting a new feature
1. Identify which plugin and which feature you are building.
2. Check the table above to find which audits are relevant.
3. Read the relevant audit sections **before writing code** — not after.
4. Treat every `[NOTE]` block for the feature you are building as a checklist item. Implement it, skip it with a documented reason, or flag it for the user to decide.

### During a PR review
Every PR for Nexus should include a section: **"Audit notes addressed."** List each audit note that applies to the code in the PR and mark it as: implemented, deferred (with reason), or N/A.

### When adding a new feature not in the spec
Before building anything new, ask: does this feature have implications for any of the six audit domains? If it touches user interaction → check audit-00. If it touches files → check audit-02. If it runs on mobile → check audit-05. If it's expensive → check audit-06.

### When something breaks in production
Go to `audit-02-failure-modes.md` first. The failure mode may already be documented with a recovery path.

---

## Priority Order for Implementation

If time is limited and not all audit notes can be implemented, use this priority stack:

| Priority | Audit Notes | Reason |
|----------|------------|--------|
| P0 (ship blocker) | FM-08 (Private canary), FM-01 (capture toast), PERF NOTE 8 (async auto-linker) | Data loss or privacy violation |
| P1 (ship with these) | PSY notes on capture draft, reading timer, inbox one-at-a-time | Core ADHD usability |
| P2 (week 2) | OB notes on progressive reveal, onboarding flow | Retention |
| P3 (week 3+) | PQ notes on prompt templates, quality gates | Output quality |
| P4 (v1.1) | MOB notes on FAB, swipe gestures, share sheet | Mobile polish |
| P5 (v2.0) | PERF notes on virtual scrolling, graph WebGL, TF-IDF | Scale |

---

## A Note on the user Specifically

These audits were written for the user — not a generic user. Key things about the user that informed audit decisions:

- **ADHD, not neurotypical.** Every friction point that a neurotypical user might work around is a system-abandonment risk for the user.
- **PhD-track, intellectually serious.** The challenge questions need to be genuinely hard. Don't water them down.
- **USF sophomore, systems thinker.** He thinks in models and frameworks. The knowledge graph is not a gimmick for him — it is a genuine cognitive tool.
- **Ubuntu server at home (OpenClaw project).** He is technically proficient. Error messages can be technical; they don't need to be dumbed down.
- **Strong opinions, reactive to prescription.** The system must feel self-directed. Any feature that feels like it is managing him will be turned off.
- **Austrian economics interest, institutionalist views.** Challenge questions that touch his research areas (agent-based modeling, public choice, sound money) will generate disproportionate engagement. The challenge injector prompt can be tuned to his interests over time.

---

*All audit notes are marked with their audit ID prefix (PSY, IA, FM, OB, PQ, MOB, PERF) for cross-reference. When a Claude Code session completes a note, mark it with a checkmark in the relevant audit document.*
