# Audit 06 — Performance
**Auditor Role:** Performance Engineer / Systems Optimizer  
**Subject:** the user (personal build)  
**Scope:** Plugin startup time, vault-scale bottlenecks, Cowork script efficiency, memory usage, and the performance thresholds above which Nexus becomes a friction source rather than a friction reducer.

> All `[PERF NOTE]` blocks are additive suggestions. The original spec is untouched. Claude Code treats each note as an optional implementation detail or acceptance criterion.

---

## The Core Question This Audit Answers

Obsidian plugins run inside a sandboxed Electron app on a single thread shared with the UI. Any plugin operation that blocks this thread — even for 200ms — produces a visible freeze. For ADHD users, perceived sluggishness is a trust-destroyer. A system that "feels slow" gets avoided, regardless of its actual utility. This audit identifies every operation in Nexus that could block the UI thread and proposes mitigations.

---

## Performance Targets

These are the thresholds the audit holds every feature to:

| Operation | Target | Maximum Acceptable |
|-----------|--------|--------------------|
| Capture modal open | < 50ms | 150ms |
| Capture file write | < 100ms | 300ms |
| Inbox load (100 items) | < 200ms | 500ms |
| Inbox load (1000 items) | < 500ms | 1000ms |
| Random note selection | < 50ms | 100ms |
| Plugin startup (cold) | < 500ms | 1500ms |
| Points.json read | < 10ms | 50ms |
| Knowledge graph render (500 nodes) | < 1000ms | 2000ms |
| Auto-linker (per pair comparison) | async, no UI block | — |
| Challenge injector (per note) | async, no UI block | — |

---

## Audit Findings

### PERF-01: Plugin startup reads on large vaults

**Problem:** At startup, each Nexus plugin will likely need to: scan the vault for note counts, read `points.json`, check for Inbox items, and load the level state. On a vault with 5,000+ notes, a naive `vault.getMarkdownFiles()` call that iterates the entire file tree on every startup can take 1-2 seconds.

> **[PERF NOTE 1]**  
> **Cache the file index.** On startup, build a `NexusFileIndex` in memory that maps folder → file list. This is built once on startup and updated incrementally via Obsidian's `vault.on('create')`, `vault.on('delete')`, and `vault.on('rename')` events. Never call `vault.getMarkdownFiles()` and re-scan the full vault at runtime — use the index.

> **[PERF NOTE 2]**  
> **Defer non-critical startup reads.** The Inbox count badge and `points.json` read must be fast (user sees them immediately). Reading the full note list for the knowledge graph, computing progress bars, and loading the autolink log can be deferred with `setTimeout(() => heavyInit(), 2000)` — after the UI has rendered. Use Obsidian's `app.workspace.onLayoutReady` hook to ensure the vault is ready before any reads begin.

---

### PERF-02: The Inbox view on large inboxes

**Problem:** If the user goes two weeks without processing his Inbox, it could accumulate 100+ items. Rendering all of them at once — with previews, timestamps, and action buttons — will be slow and produce a laggy scroll.

> **[PERF NOTE 3]**  
> Implement **virtual scrolling** in the Inbox view. Only render the items currently visible in the viewport plus a buffer of ±5 items above and below. As the user scrolls, items are rendered and unrendered from the DOM. This keeps the DOM node count constant regardless of inbox size. Libraries: Obsidian's native API doesn't have this built in — implement it with a simple `IntersectionObserver`-based approach or a minimal virtualization utility.

> **[PERF NOTE 4]**  
> Cap note preview text in the Inbox at **300 characters.** Reading a full note from disk and rendering all of it for every Inbox item is expensive. Truncate at 300 characters and show a "..." indicator. The user is not reading notes in the Inbox — they are triaging them.

---

### PERF-03: The Random Note Button on large vaults

**Problem:** The random note button must exclude `Private/` and `Inbox/` and select from all remaining notes. On a 5,000-note vault, building this candidate list on every press is a performance risk if done naively.

> **[PERF NOTE 5]**  
> Use the **NexusFileIndex** (see PERF NOTE 1) to maintain a pre-filtered list of "randomizable" notes: all notes excluding `Private/` and `Inbox/`. Update this list when files are created, deleted, or moved — not on every button press. The button press itself just calls `list[Math.floor(Math.random() * list.length)]` — which is O(1) and instantaneous.

---

### PERF-04: The Auto-Linker on a large vault

**Problem:** The auto-linker does pairwise comparison of all Concepts and Sources notes. If the user has 200 concept notes and 100 source notes, the number of potential pairs is (300 × 299) / 2 = 44,850. Even if each API call is fast, 44,850 API calls per day is untenable — in both time and cost.

> **[PERF NOTE 6]**  
> Implement a **smart candidate pre-filter** before any API calls. Use TF-IDF or simple keyword co-occurrence (pure JavaScript, no external library) to identify the top 20 most thematically similar note pairs. Only send those 20 pairs to the API. This reduces API calls from potentially thousands to a manageable fixed number per run.

> **[PERF NOTE 7]**  
> Track which pairs have already been evaluated in `_nexus/autolink-evaluated.json`. A pair is only re-evaluated if either note has been modified since the last evaluation. This prevents re-sending the same pairs to the API every day.

> **[PERF NOTE 8]**  
> The auto-linker must run **entirely asynchronously** with no UI blocking. Use `async/await` with `setImmediate()` or `setTimeout(0)` yielding between API calls to prevent blocking the Obsidian main thread. The user should be able to continue using Obsidian normally while the linker runs in the background.

---

### PERF-05: The Knowledge Graph View

**Problem:** The spec calls for a visual graph of all Concepts and Sources notes and their links. Rendering this as a live graph using a canvas or SVG-based library can be extremely expensive at scale. A vault with 300 connected notes can produce 500+ edges, which will slow or crash a naive graph renderer.

> **[PERF NOTE 9]**  
> Use Obsidian's native graph view where possible (the spec says "use Obsidian's graph view" under "What Not To Build" — verify whether the Nexus graph is intended to be a filtered subset of the native graph or a custom renderer). If it is a custom renderer, use **WebGL-based rendering** via a library like `sigma.js` or `cytoscape.js` rather than SVG — SVG graph layouts do not scale past ~200 nodes without becoming unusable.

> **[PERF NOTE 10]**  
> Implement **level-of-detail rendering**: at zoom-out, show nodes as dots with no labels. At zoom-in, show node titles. At maximum zoom, show node content previews. This prevents the graph from attempting to render 500 text labels simultaneously, which is the primary cause of graph view sluggishness.

> **[PERF NOTE 11]**  
> **Do not recompute the graph layout on every render.** Compute the layout once and cache it in `_nexus/graph-layout.json`. Recompute only when notes are added, deleted, or their links change. A cached layout loads in milliseconds; a freshly computed force-directed layout on 300 nodes takes 2-5 seconds.

---

### PERF-06: `points.json` read/write contention

**Problem:** `points.json` is read by Nexus Rewards and written by Nexus Habits and Cowork. If two operations try to read/write simultaneously (habit log submitted while Cowork digest is running), the file could be read mid-write.

> **[PERF NOTE 12]**  
> Implement a simple **file lock mechanism** using a companion `points.json.lock` file. Before any write: check for the lock file, create it, write, delete it. Before any read: check for the lock file and wait 50ms before retrying (maximum 3 retries). This is a lightweight cooperative lock — sufficient for this use case since Cowork and the plugin are not truly concurrent.

---

### PERF-07: The weekly digest reading all habit logs

**Problem:** The weekly digest script reads "all habit logs from the past 7 days." As habits accumulate over months, the number of log files grows unbounded. The script must not read all log files ever written — only recent ones.

> **[PERF NOTE 13]**  
> Structure habit logs as dated files: `_nexus/habits/{habit-name}/{YYYY-MM-DD}.md`. The weekly digest script then only reads files from the past 7 days — it can query by filename without scanning file contents. This makes the digest script O(7 × habits) not O(all log entries ever).

---

### PERF-08: Plugin memory usage over long sessions

**Problem:** Obsidian users often leave the app open for days or weeks. A plugin that accumulates memory over time (event listeners not cleaned up, growing in-memory caches, animation timers not cleared) will cause Obsidian to slow down or crash.

> **[PERF NOTE 14]**  
> Every plugin must implement `onunload()` that: removes all registered event listeners, clears all intervals and timeouts, destroys any canvas or WebGL contexts, and nullifies large in-memory objects. Obsidian's plugin lifecycle calls `onunload()` when the plugin is disabled — make sure this is thorough.

> **[PERF NOTE 15]**  
> Cap the **NexusFileIndex** (PERF NOTE 1) at a maximum of 10,000 entries. If the vault exceeds this, fall back to direct filesystem reads and log a warning. This prevents the index from consuming unbounded memory in extreme cases.

---

## Performance Testing Protocol

> **[PERF NOTE 16]**  
> Before any release, run these tests against a **synthetic large vault**:  
> - 1,000 notes in `Concepts/`  
> - 500 notes in `Sources/`  
> - 200 notes in `Inbox/`  
> - 100 notes in `Private/`  
> - `points.json` with 10,000 log entries  
>  
> Generate this synthetic vault with a script in `cowork/test/generate-test-vault.js`. Check every timed operation against the targets in the table at the top of this audit. Any operation that exceeds its maximum acceptable threshold blocks release.

> **[PERF NOTE 17]**  
> Add **developer-mode performance logging** behind a settings toggle: *"Enable performance logging."* When on, every major operation logs its duration to the browser console with a `[Nexus Perf]` prefix. This makes regression detection during development fast and objective.
