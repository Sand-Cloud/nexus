# Nexus Build Status

> **This file is the handoff document.** Future Claude Code sessions should read this first and update it as work progresses.

**Last updated:** 2026-04-02

## Overview

Nexus is a suite of three Obsidian community plugins (nexus-core, nexus-habits, nexus-rewards) plus a Cowork automation layer. It adds reward loops, AI automation, and habit structure to Obsidian for personal knowledge management.

**Workspace root:** `/path/to/nexus`

## Phase 1 — Nexus Core: COMPLETE ✓ (confirmed working in vault)

All source files written and compiling cleanly. Build produces 13KB `main.js`.

### Vault deployment
- Plugin folder is a symlink — the project directory IS the vault plugin folder. No separate copy step needed.
- Vault: `/path/to/vault`
- Plugin live at: `<vault>/.obsidian/plugins/nexus-core/`
- To deploy after any rebuild: toggle plugin off/on in Settings → Community Plugins (or reload app)

### Known bug fixed
- `ensureFolderExists()` in `utils.ts` originally threw "Folder already exists" on plugin load because Obsidian's vault index lags behind the filesystem at startup. Fixed by catching that specific error and returning early. Do not revert this — the try/catch is load-order safety, not sloppiness.

### Files implemented (nexus-core/src/):

| File | Purpose | Status |
|------|---------|--------|
| constants.ts | PRIVATE_FOLDER, folder paths, view type IDs, command IDs | Done |
| settings.ts | NexusCoreSettings interface, settings tab (Private shown read-only) | Done |
| utils.ts | Privacy enforcement: isPrivatePath(), ensureFolderExists(), getEligibleFiles(), moveFile(), moveToPrivate(), sanitizeFilename() | Done |
| capture.ts | CaptureModal — optional title input (names file for sorting, fallback to timestamp), textarea, draft preservation (debounced to settings), Enter to submit, char counter, FM-01 toast on write, FM-02 buffer fallback | Done |
| templates.ts | generateSourceTemplate(), generateConceptTemplate(), generateNoteTemplate() — pure string generators with YAML frontmatter | Done |
| inbox.ts | InboxView (ItemView) — focus mode + list mode, oldest-first sort, three-step promote (type → subfolder → title), subfolder support for concept notebooks, Link via FuzzySuggestModal, Discard to trash | Done |
| blackbox.ts | Toggle active note in/out of Private/, privacy banner on open private notes | Done |
| random-note.ts | Dice ribbon icon + command, excludes Private/ and Inbox/, pure Math.random() | Done |
| main.ts | Plugin lifecycle — registers all commands, views, icons, settings tab, ensures folder structure on load | Done |
| styles.css | All component styles, .nexus- prefix, 44px touch targets, Obsidian CSS vars | Done |

### Key design decisions made:
- `PRIVATE_FOLDER` constant is single source of truth in constants.ts, imported everywhere
- 5-layer privacy enforcement: constant → isPrivatePath() gate → utility enforcement → no implicit reads → runtime banner
- Draft preservation uses debounced save to plugin settings (300ms), persists through app crash
- Capture toast fires AFTER confirmed vault write (FM-01), failure writes to capture buffer (FM-02)
- Capture supports optional title for named files (easy sorting); blank = timestamp fallback (zero friction)
- Inbox promote is three-step: type → subfolder (optional, creates nested folders like Concepts/Philosophy/) → title
- Concept subfolders act as "notebooks" for grouping related ideas
- Inbox sorts oldest-first, focus mode shows 1-at-a-time with time estimate
- All interactive elements 44px minimum for mobile touch targets
- manifest.json: id="nexus-core", version="0.1.0", isDesktopOnly=false

### manifest.json and package.json:
- Updated from sample-plugin boilerplate to nexus-core identity
- Author: the author
- version: 0.1.0

### Hotkeys (must be set manually — Obsidian does not allow programmatic defaults)
Recommended bindings — set in Settings → Hotkeys → search "nexus":
- `Nexus Core: Capture a thought` → `Ctrl+Shift+C`
- `Nexus Core: Toggle private` → `Ctrl+Shift+P`
- `Nexus Core: Open random note` → `Ctrl+Shift+R`

### Additional docs written this phase
- `docs/VAULT-FOLDERS.md` — purpose and rules for all 5 vault folders
- `docs/HOTKEYS.md` — hotkey setup guide
- `docs/BUILD-STATUS.md` — this file

### Audit items addressed in Phase 1
| ID | Description | Status |
|----|-------------|--------|
| FM-01 | Toast fires on confirmed write, not modal close | Done |
| FM-02 | Capture buffer fallback on write failure | Done |
| FM-08 | Private folder hard exclusion | Done |
| PSY | Auto-focus, draft preservation, char counter | Done |
| PSY | Oldest-first inbox, focus mode, time estimate | Done |
| IA-01 | Default to Concept in promote flow | Done |
| IA-08 | Type-first two-step promote | Done |
| IA-11 | `type:` frontmatter on all created notes | Done |
| MOB-03 | Visible submit button (not just Enter key) | Done |
| MOB-04 | Draft persists across app switch via settings | Done |
| MOB-06 | 44px minimum touch targets | Done |

### Audit items deferred to later phases
| ID | Description | Deferred to |
|----|-------------|-------------|
| IA-09 | "Later" action in inbox | Phase 1.1 |
| MOB-05 | Swipe gestures for inbox | Phase 1.1 |
| MOB-07 | Floating action button on mobile | Phase 1.1 |
| FM-15 | Automated privacy test in CI | Phase 1.1 |
| FM-16 | Runtime canary file for Private/ | Phase 1.1 |
| OB-03 | Progressive feature reveal | Phase 2 |

## Phase 2 — Nexus Habits: COMPLETE ✓

All source files written and compiling cleanly. Build produces 23KB `main.js`.

### Vault deployment
- Same symlink pattern as nexus-core
- Plugin live at: `<vault>/.obsidian/plugins/nexus-habits/`
- To deploy: toggle plugin off/on in Settings → Community Plugins (or reload app)

### Files implemented (nexus-habits/src/):

| File | Purpose | Status |
|------|---------|--------|
| constants.ts | PRIVATE_FOLDER (independent), folder paths, command IDs | Done |
| types.ts | All interfaces: HabitDefinition, PointsLedger, ReadingSessionData, HabitLogData, PointsBreakdown, StreakData | Done |
| utils.ts | isPrivatePath() (mirrors core), ensureFolderExists(), atomicWriteJSON(), readJSON(), todayISO(), nowISO() | Done |
| sources.ts | getSourceFiles(), SourceSuggestModal, parsePageInput() (fuzzy: "pp. 45-67", "Chapter 3", bare numbers) | Done |
| star-rating.ts | createStarRating() — 5-star tap component, 44px targets, default 3 | Done |
| timer-widget.ts | createTimerWidget() — SVG pulsing ring animation, MM:SS tabular-nums, timer-only (no text input for duration) | Done |
| reading-store.ts | writeReadingSession(), getReadingSessionFiles(), getSessionCountForSource(), getTotalDurationForSource() | Done |
| reading-modal.ts | Full reading log modal: Continue Last Source, source picker, timer, fuzzy pages, 5-star quality, takeaway (required), extended notes, bottom submit, points integration | Done |
| habit-store.ts | addHabit(), removeHabit(), getHabit(), PRESET_TEMPLATES (Reading/Exercise/Writing/Study/Journaling), unique ID generation | Done |
| habit-wizard.ts | Multi-step wizard: Name (with template buttons) → Type → Unit → Goal (default weekly) → Confirm | Done |
| habit-log-store.ts | writeHabitLog(), getHabitLogFiles(), getLastLogDate(), daysSince() | Done |
| habit-log-modal.ts | Habit picker with "last logged X days ago", timer + value + quality + notes, points integration | Done |
| points.ts | calculatePoints(), updateStreak() (non-punishing), applyPoints(), personal best detection, note length bonus | Done |
| points-store.ts | readLedger() with schema validation, writeLedger(), awardPoints() with in-memory mutex | Done |
| toast.ts | showPointsToast() — minimal earning toast with breakdown, warmer first-points message | Done |
| commands.ts | registerCommands() — log-reading, log-habit, create-habit | Done |
| settings.ts | NexusHabitsSettingTab — default quality slider, points toast toggle, privacy display | Done |
| main.ts | Plugin lifecycle — folder init, command/ribbon registration, settings | Done |
| styles.css | All component styles: timer animation (@keyframes nexus-pulse), star rating, wizard, habit picker, 44px touch targets | Done |

### Key design decisions:
- PRIVATE_FOLDER declared independently in constants.ts (second enforcement layer, mirrors core exactly)
- Duration is timer-only — no text input, written by start/stop timer code only
- Timer uses SVG pulsing ring animation (CSS @keyframes), freezes green on stop
- Note length bonus: floor(charCount / 100) * 2, capped at 20 points
- Points formula: base = max(duration × quality, 5), streak multiplier (1.0 + 0.1/day, cap 2.0), PB +25%, goal +50, note bonus
- Non-punishing streaks: missing a day pauses multiplier to 1.0, currentDays never resets
- Minimum 5 points for any log (rewards showing up)
- First-ever points get warmer message ("You're on the board!")
- Points.json writes use in-memory promise-chain mutex
- Habit logs stored as dated files: `_nexus/habits/{id}/YYYY-MM-DD.md`
- Multiple same-day sessions: `-2.md`, `-3.md` suffixes
- manifest.json: id="nexus-habits", version="0.1.0", isDesktopOnly=false

### Phase 2/3 boundary:
- Phase 2 ONLY writes points.json and shows earning toast
- Phase 3 (nexus-rewards) reads points.json for levels, milestones, confetti, progress bars
- Phase 2 has no level display, no milestones, no celebrations beyond the toast

### Audit items addressed in Phase 2
| ID | Description | Status |
|----|-------------|--------|
| PSY-01 | Timer-only duration (not editable), animated ring | Done |
| PSY-02 | Fuzzy page input (ranges, chapters, bare numbers) | Done |
| PSY-03 | 5-star rating default 3 | Done |
| PSY-04 | Takeaway is only required field | Done |
| PSY-05 | "Continue last source" button | Done |
| PSY-06 | Wizard flow for habit creation | Done |
| PSY-07 | Pre-built habit templates | Done |
| PSY-08 | Default weekly cadence (not daily) | Done |
| PSY-09 | Quick log path via habit picker | Done |
| PSY-10 | "Last logged X days ago" display | Done |
| PSY-11-15 | Points formula + immediate toast + minimum 5 pts | Done |
| FM-02/03 | Schema validation + mutex writes for points.json | Done |
| PERF-13 | Dated files per habit folder | Done |
| MOB-08/09 | Bottom submit, thumb-reachable, 44px targets | Done |

## Phase 3 — Nexus Rewards: COMPLETE ✓

All source files written and compiling cleanly. Build produces main.js.

### Vault deployment
- Same symlink pattern as nexus-core
- Plugin live at: `<vault>/.obsidian/plugins/nexus-rewards/`
- To deploy: toggle plugin off/on in Settings → Community Plugins (or reload app)

### DROPPED: Custom Knowledge Graph View
The spec's "What Not To Build" section says: "a graph view (use Obsidian's)". Obsidian's built-in graph view already visualizes `[[wikilinks]]` between all notes. The Cowork auto-linker (Phase 4) feeds new links into that graph automatically. Building a custom graph violates the core philosophy ("does this do something Obsidian's core cannot do?"). Use Obsidian's graph. Phase 3 focuses on things Obsidian can't do: progress bars, celebrations, invisible milestones, levels.

### Files implemented (nexus-rewards/src/):

| File | Purpose | Status |
|------|---------|--------|
| constants.ts | PRIVATE_FOLDER (independent), folder paths, view type, points per level | Done |
| types.ts | PointsLedger (read-only copy), NexusRewardsSettings, LevelInfo, ProgressBarData, CelebrationType, MilestoneDefinition | Done |
| utils.ts | isPrivatePath() (mirrors core), readJSON() | Done |
| points-reader.ts | PointsCache — 2s TTL cached ledger reader with validation | Done |
| levels.ts | computeLevel() — floor(totalPoints/50)+1, 16 academic titles, detectLevelUp() | Done |
| progress.ts | calculateProgressBars() — level, streak (7-day), reading sessions (5/week) | Done |
| milestones.ts | Scalable series milestones (captures, reading, points, streak) + one-shot milestones (Researcher, Confidant, Serendipity, Inbox Zero, Questioned) | Done |
| celebrations.ts | fireConfetti() (CSS particles), showCelebrationBanner() (pop-in/fade-out), playCelebrationSound() (Web Audio C5-E5-G5 chime) | Done |
| sidebar.ts | RewardsSidebarView — level display, stats, weekly progress bars, milestone display with progress bars for locked milestones, close button | Done |
| settings.ts | NexusRewardsSettingTab — sound toggle, level titles toggle, folder paths, milestone reset with confirmation | Done |
| main.ts | Plugin lifecycle — view/command registration, points change listener, debounced milestone checks, celebration orchestration | Done |
| styles.css | All styles: level display, stats, progress bars (8px + 4px milestone), milestones (achieved/locked/divider), confetti, celebration banner, mobile responsive | Done |

### Key design decisions:
- Read-only plugin — never writes to points.json, habit logs, or vault files
- PRIVATE_FOLDER declared independently (third enforcement layer)
- Points cache with 2s TTL prevents excessive disk reads
- Level formula: floor(totalPoints / 50) + 1, with 16 escalating academic titles
- Milestone system: series-based (escalating thresholds that keep growing) + one-shot (fire once)
- All milestone IDs stored in settings.firedMilestones to prevent re-triggering
- Celebrations: CSS-only confetti (no canvas), Web Audio chime (no audio files), banner with pop/fade animations
- Sidebar close button via addAction("x") — Obsidian's idiomatic pattern
- Locked milestones show mini progress bars with current/target values
- Non-punishing design: streaks pause, never reset; minimum 5 points for any activity
- Mobile responsive at 375px breakpoint
- manifest.json: id="nexus-rewards", version="0.1.0", isDesktopOnly=false

### Audit items addressed in Phase 3
| ID | Description | Status |
|----|-------------|--------|
| PSY-11 | Immediate point feedback via sidebar refresh | Done |
| PSY-12 | Invisible milestones (never shown in advance, surprise reveals) | Done |
| PSY-13 | Variable ratio rewards via milestone system | Done |
| PSY-14 | Non-punishing streaks (pause, never reset) | Done |
| PSY-15 | Academic-themed level titles | Done |
| FM-05 | Cowork status placeholder (Questioned milestone, graceful degradation) | Done |
| OB-03 | Progressive feature reveal via milestone unlocks | Done |

### Phase 4 prep (slug system, added 2026-04-02)
- `generateSlug()` added to nexus-core/src/utils.ts
- All three templates (source, concept, note) now include `slug` and `aliases` in YAML frontmatter
- Collision detection in inbox.ts promote flow — scans vault metadata, appends `-2`, `-3` on conflict
- Slug rules: lowercase kebab-case, first 3-5 words, max 30 characters

## Phase 4 — Cowork Configuration: NOT STARTED

Three cron scripts: Auto-linker (daily), Challenge injector (every 2-3 days), Weekly digest (Sundays). All must exclude Private/.

## Documentation: IN PROGRESS

| Doc | Status |
|-----|--------|
| HOW-TO-USE.md | Done |
| SETUP.md | Done |
| VAULT-FOLDERS.md | Done |
| HOTKEYS.md | Done |
| DEPLOYMENT.md | Done |
| BUILD-STATUS.md | Done |
| ARCHITECTURE.md | Not started |
| CONTRIBUTING.md | Not started |
| Per-plugin READMEs | Not started (boilerplate only) |

## Audit Documents

Eight audit docs exist in `Audits/` covering psychology/ADHD, information architecture, failure modes, onboarding, Cowork prompt quality, mobile UX, and performance. All are additive — spec is source of truth.

Priority stack: P0 (FM-08 Private canary, FM-01 capture toast, PERF-08 async auto-linker) → P1 (PSY capture/inbox/reading) → P2 (OB onboarding) → P3 (PQ prompts) → P4 (MOB mobile polish) → P5 (PERF scale).
