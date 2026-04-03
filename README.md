# Nexus

A suite of three Obsidian community plugins that add capture workflows, habit tracking, and a reward system to your personal knowledge vault. Designed for focused, ADHD-friendly knowledge management.

> Built with the assistance of [Claude Code](https://claude.ai/claude-code).

---

## What Is Nexus?

Nexus is three plugins that work together inside [Obsidian](https://obsidian.md/):

| Plugin | What It Does |
|--------|-------------|
| **nexus-core** | Quick capture modal, inbox processing queue, privacy toggle, random note button |
| **nexus-habits** | Reading session logging, custom habit tracking, points system |
| **nexus-rewards** | Levels, progress bars, invisible milestone system, confetti celebrations |

A fourth automation layer (Cowork) is planned for Phase 4 — see `docs/COWORK-PROMPTS.md` for the design.

---

## How It Works

### The Vault Structure

Nexus creates and manages five folders in your Obsidian vault:

```
vault/
├── Inbox/       ← captured thoughts land here
├── Sources/     ← literature notes (books, articles, videos)
├── Concepts/    ← atomic idea notes
├── Private/     ← hard exclusion zone — no plugin reads this, ever
└── _nexus/      ← system data (points.json, habit logs, weekly digests)
```

### The Core Workflow

1. **Capture** — Press `Ctrl+Shift+C` anywhere in Obsidian. Type a thought. Hit Enter. It lands in `Inbox/` as a timestamped markdown file. The modal auto-focuses, preserves drafts, and confirms the write with a toast.

2. **Process** — Open the inbox view (ribbon icon). Work through items one at a time. Each item has three actions:
   - **Promote** — move to `Sources/` or `Concepts/` with a generated template
   - **Link** — attach to an existing note via fuzzy search
   - **Discard** — send to Obsidian trash

3. **Log habits** — Use `Log reading session` or `Log habit` commands to record activity. Duration is measured by a start/stop timer (no manual entry). Each log earns points.

4. **Earn rewards** — The rewards sidebar shows your current level (one of 16 academic titles), weekly progress bars, and unlocked milestones. Milestones fire as surprise events — thresholds are never shown in advance.

### Privacy

The `Private/` folder is a hard exclusion zone enforced at the code level. Every filesystem operation in every plugin checks for `Private/` before executing. No plugin reads, indexes, or processes any file inside it. A visible banner appears at the top of any private note as confirmation.

### Points System

Every logged session earns points:
- **Base**: `max(duration × quality, 5)` — minimum 5 points for showing up
- **Streak multiplier**: `1.0 + (0.1 × consecutive days)`, capped at 2.0x
- **Streak is non-punishing**: missing a day pauses the multiplier at 1.0 — it never resets
- **Personal best bonus**: +25% if this session beats your longest for this habit
- **Goal bonus**: +50 points on completion
- **Note bonus**: `floor(charCount / 100) × 2`, capped at 20 points

---

## Setup

### Prerequisites

- [Obsidian](https://obsidian.md/) v1.0+
- [Node.js](https://nodejs.org/) v18+ (for building)
- Git

### 1. Clone

```bash
git clone https://github.com/your-username/nexus.git
cd nexus
```

### 2. Build All Three Plugins

```bash
cd nexus-core && npm install && npm run build && cd ..
cd nexus-habits && npm install && npm run build && cd ..
cd nexus-rewards && npm install && npm run build && cd ..
```

Each build produces a `main.js` in the plugin root.

### 3. Deploy to Your Vault

Get each plugin folder into your vault's `.obsidian/plugins/` directory.

**Option A — Symlinks (recommended for development):**

```bash
# macOS/Linux
vault="/path/to/your/vault/.obsidian/plugins"
ln -s /path/to/nexus/nexus-core "$vault/nexus-core"
ln -s /path/to/nexus/nexus-habits "$vault/nexus-habits"
ln -s /path/to/nexus/nexus-rewards "$vault/nexus-rewards"
```

```powershell
# Windows (PowerShell as Administrator)
$vault = "C:\path\to\your\vault\.obsidian\plugins"
New-Item -ItemType Junction -Path "$vault\nexus-core" -Target "C:\path\to\nexus\nexus-core"
New-Item -ItemType Junction -Path "$vault\nexus-habits" -Target "C:\path\to\nexus\nexus-habits"
New-Item -ItemType Junction -Path "$vault\nexus-rewards" -Target "C:\path\to\nexus\nexus-rewards"
```

**Option B — Copy (stable production use):**

```bash
vault="/path/to/your/vault/.obsidian/plugins"
for plugin in nexus-core nexus-habits nexus-rewards; do
  mkdir -p "$vault/$plugin"
  cp "nexus/$plugin/main.js" "$vault/$plugin/"
  cp "nexus/$plugin/manifest.json" "$vault/$plugin/"
  cp "nexus/$plugin/styles.css" "$vault/$plugin/" 2>/dev/null
done
```

### 4. Enable in Obsidian

1. Open Obsidian
2. **Settings → Community Plugins** → turn off Restricted Mode
3. Enable **Nexus Core**, **Nexus Habits**, **Nexus Rewards**
4. Restart Obsidian (or toggle each plugin off/on)

### 5. Set Hotkeys

**Settings → Hotkeys**, search "nexus":

| Command | Recommended Hotkey |
|---------|-------------------|
| Nexus Core: Capture a thought | `Ctrl+Shift+C` |
| Nexus Core: Toggle private | `Ctrl+Shift+P` |
| Nexus Core: Open random note | `Ctrl+Shift+R` |

### 6. Verify

- Press `Ctrl+Shift+C` — capture modal should open and auto-focus
- Type something and submit — check that a file appears in `Inbox/`
- Open the inbox view (inbox ribbon icon) — your capture should appear
- Click the trophy ribbon icon — rewards sidebar should open

---

## Usage Guide

See [`docs/HOW-TO-USE.md`](docs/HOW-TO-USE.md) for the full user guide covering:
- Capture workflow and keyboard shortcuts
- Inbox processing (promote, link, discard)
- Logging reading sessions with the timer
- Creating and logging custom habits
- Understanding the points breakdown
- The rewards sidebar and milestone system
- Using the random note button

---

## Architecture

### Plugin Structure

Each plugin is an independent TypeScript/esbuild project:

```
nexus-core/
├── src/
│   ├── main.ts         — plugin lifecycle, command registration
│   ├── capture.ts      — capture modal with draft preservation
│   ├── inbox.ts        — inbox view, promote/link/discard flow
│   ├── blackbox.ts     — private note toggle
│   ├── random-note.ts  — random note ribbon button
│   ├── templates.ts    — source/concept/note template generators
│   ├── settings.ts     — settings tab
│   ├── utils.ts        — privacy enforcement, file operations
│   ├── constants.ts    — PRIVATE_FOLDER, paths, command IDs
│   └── styles.css
├── manifest.json
└── esbuild.config.mjs
```

`nexus-habits/` and `nexus-rewards/` follow the same structure.

### Data Flow

```
User action
  → nexus-core (captures, promotes, toggles private)
  → nexus-habits (logs session, writes _nexus/points.json)
  → nexus-rewards (reads points.json, shows sidebar, fires celebrations)
```

`nexus-rewards` is read-only — it never writes to vault files or `points.json`.

### Key Design Decisions

- **PRIVATE_FOLDER constant** — declared independently in each plugin's `constants.ts`. Privacy enforcement does not depend on cross-plugin coordination.
- **Atomic points.json writes** — an in-memory promise-chain mutex prevents concurrent write corruption.
- **Timer-only duration** — reading/habit logs measure duration via start/stop timer, never a text field. This eliminates estimation error.
- **Non-punishing streaks** — missing a day pauses the streak multiplier at 1.0; the streak counter never resets.
- **Invisible milestones** — thresholds are never shown in advance. Milestones fire as surprise events. This uses variable-ratio reinforcement to sustain engagement.
- **5-layer privacy enforcement** — constant definition → `isPrivatePath()` gate → utility function enforcement → no implicit reads → runtime banner on open.

---

## Project Status

| Phase | Plugin | Status |
|-------|--------|--------|
| 1 | nexus-core | Complete |
| 2 | nexus-habits | Complete |
| 3 | nexus-rewards | Complete |
| 4 | Cowork automation | Not started |

See [`docs/BUILD-STATUS.md`](docs/BUILD-STATUS.md) for detailed per-phase notes and design decisions.

---

## Documentation

| Doc | Description |
|-----|-------------|
| [`docs/HOW-TO-USE.md`](docs/HOW-TO-USE.md) | Full user guide |
| [`docs/SETUP.md`](docs/SETUP.md) | Installation and deployment |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Dev/prod deployment guide |
| [`docs/VAULT-FOLDERS.md`](docs/VAULT-FOLDERS.md) | Vault folder reference |
| [`docs/HOTKEYS.md`](docs/HOTKEYS.md) | Hotkey setup |
| [`docs/COWORK-PROMPTS.md`](docs/COWORK-PROMPTS.md) | Phase 4 automation prompts |
| [`docs/BUILD-STATUS.md`](docs/BUILD-STATUS.md) | Build status and design log |
| [`Audits/`](Audits/) | Design audits (psychology, IA, failure modes, mobile, performance) |

---

## Tech Stack

- **Language:** TypeScript
- **Build:** esbuild, tsc, ESLint
- **Runtime:** Obsidian plugin API (Electron)
- **Platforms:** Desktop (Windows, macOS, Linux) and Obsidian Mobile

---

## License

See [nexus-core/LICENSE](nexus-core/LICENSE).
