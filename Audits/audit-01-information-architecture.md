# Audit 01 — Information Architecture
**Auditor Role:** Information Architect / Knowledge Systems Designer  
**Subject:** the user (personal build)  
**Scope:** Folder structure, note taxonomy, categorization friction, and whether the system's organizational logic matches how the user's brain actually works day-to-day.

> All `[IA NOTE]` blocks are additive suggestions. The original spec is untouched. Claude Code treats each note as an optional implementation detail or acceptance criterion.

---

## The Core Question This Audit Answers

A knowledge system fails not when it breaks, but when filing something into it requires a decision. Every time the user has to think "where does this go?" is a moment the system is working against him. This audit identifies every decision point in the current folder structure and proposes ways to eliminate or defer them.

---

## Current Folder Structure (from spec)

```
Vault root
├── Inbox/           ← capture landing zone
├── Sources/         ← literature notes
├── Concepts/        ← idea pages
├── Private/         ← black box, excluded from all AI
└── _nexus/          ← system data (points.json, logs, weekly digests)
```

Plus implicit freeform notes that live everywhere else.

---

## Audit Findings

### 1. The Sources / Concepts boundary will blur immediately

**Problem:** The spec defines Sources as "literature notes" and Concepts as "idea pages." In practice, many of the user's notes will not fit cleanly into either. A note about Austrian economics — is that a Concept or a Source for Mises' *Human Action*? A note about a podcast episode? A personal essay he's drafting? A clipping from a paper?

The moment filing requires judgment, ADHD task paralysis kicks in and the note stays in Inbox forever.

> **[IA NOTE 1]**  
> Add a single rule to the spec, enforced in the UI: **"If you're not sure, make it a Concept."** Sources should only be created when there is a specific external document being read. Everything else defaults to Concepts. Add this as tooltip copy on the "Create Note" button.

> **[IA NOTE 2]**  
> Add an explicit **"Other/" or "Notes/" catch-all folder** for freeform notes that are neither Sources nor Concepts. Right now freeform notes live at the vault root by implication, which creates invisible clutter. A named catch-all is psychologically cleaner and prevents the "where does this actually live?" anxiety.

> **[IA NOTE 3]**  
> In the Inbox promote flow, when the user selects "Promote," show **three buttons: Source / Concept / Note** — not a text field asking him to choose a destination. Remove the decision; present the three options. Pre-select "Concept" as default.

---

### 2. The `_nexus/` folder is invisible but important

**Problem:** The spec correctly isolates system data in `_nexus/`. But the weekly digest, autolink log, and points file all live here and the user is expected to read them. If `_nexus/` looks like a system folder, the user won't open it intuitively.

> **[IA NOTE 4]**  
> Rename `_nexus/` to `Nexus/` (no underscore, capitalized) in the UI display only — keep the underscore on disk so it sorts to the top of the file explorer, but display it as "Nexus" in the sidebar. This makes it feel like a folder the user owns, not a folder the system owns.

> **[IA NOTE 5]**  
> Add a **Nexus folder icon** in the sidebar — distinct from the default folder icon. Obsidian supports custom folder icons via CSS. A small symbol (e.g. a node/graph icon) signals that this folder is different without requiring text.

---

### 3. `Private/` needs a sub-structure consideration

**Problem:** The spec treats `Private/` as a monolithic black box. As the vault grows, the user will want to put different kinds of private content in there — personal journal entries, sensitive research, draft ideas he's not ready to publish. Without sub-structure, `Private/` becomes its own chaos folder.

> **[IA NOTE 6]**  
> The spec should explicitly say: **`Private/` may contain any sub-folder structure the user wants.** The privacy exclusion applies to the top-level folder and everything inside it recursively. The plugin code should use a recursive path check (`path.startsWith(PRIVATE_FOLDER)`) not an exact match. Document this in ARCHITECTURE.md.

> **[IA NOTE 7]**  
> Consider a `Private/Journal/` sub-folder as a suggested default in SETUP.md. Not enforced — just suggested. ADHD users benefit from concrete starting structure rather than a blank private folder.

---

### 4. The filing moment in Inbox processing is the highest-friction point in the daily workflow

**Problem:** The "Promote" action in the Inbox requires the user to decide: what type of note is this, and where does it go? This is two decisions stacked on top of each other, at the moment he is trying to process quickly.

> **[IA NOTE 8]**  
> Split Promote into two steps with a clear UI: **Step 1 — pick a type (Source / Concept / Note / Private).** Step 2 — name it (pre-filled from the first line of the capture). That's it. No folder browsing, no path input. The plugin handles routing based on type selection.

> **[IA NOTE 9]**  
> Allow **deferred promotion**: a fourth Inbox action called "Later" that keeps the note in Inbox but flags it with a soft visual indicator. This is for notes the user captured but genuinely isn't ready to classify. Without a "Later" option, the only alternative to deciding now is leaving it unmarked in the queue — which makes it invisible.

---

### 5. The taxonomy assumes clean note boundaries

**Problem:** Real thinking doesn't produce clean note boundaries. A capture might be half-concept, half-reaction-to-a-source. A reading session might spawn three ideas that belong in Concepts. The current taxonomy assumes one capture = one note type.

> **[IA NOTE 10]**  
> Add explicit support for **splitting a capture into multiple notes** during Inbox processing. A "Split" button in the Inbox view that opens a simple interface: top half of the text becomes Note A (user assigns type), bottom half becomes Note B. This is rare but important — without it, the user will either mash unrelated ideas into one note or abandon notes that feel too mixed to classify.

---

### 6. Search will become the real navigation layer

**Problem:** As the vault grows, folder structure becomes less important than search and linking. The spec relies on Obsidian's native search, which is good — but the taxonomy above needs to be searchable by type, not just by text.

> **[IA NOTE 11]**  
> Add a **`type:` YAML frontmatter field** to all notes created by Nexus: `type: source`, `type: concept`, `type: note`, `type: private`. This is low-cost to add at creation time and high-value for filtering later. Obsidian's native search supports frontmatter filtering with `[type: concept]` syntax. Document this in HOW-TO-USE.md.

> **[IA NOTE 12]**  
> The autolink-log should be searchable by concept name. Consider storing it as structured YAML entries (not just prose) so Obsidian's search can surface "all links involving concept X." The prose format is good for reading; structured frontmatter in each entry is good for querying. Both can coexist.

---

## Summary Table

| Finding | Risk Level | Suggested Fix |
|---------|-----------|---------------|
| Sources/Concepts boundary is ambiguous | High | "When in doubt, Concept" rule + UI enforcement |
| No catch-all folder for freeform notes | Medium | Add `Notes/` folder as third note type |
| `_nexus/` looks like a system folder | Low | Display rename + custom icon |
| `Private/` has no internal structure | Low | Recursive path check + suggested sub-folders |
| Inbox Promote requires two stacked decisions | High | Split into two UI steps, type-first |
| No deferred promotion option | Medium | Add "Later" action to Inbox |
| No support for splitting a capture | Low | Add "Split" button in Inbox processing |
| Notes not queryable by type | Medium | Add `type:` YAML frontmatter to all created notes |
