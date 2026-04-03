# Audit 02 — Failure Modes
**Auditor Role:** Systems Reliability Engineer / UX Failure Analyst  
**Subject:** the user (personal build)  
**Scope:** What happens when things break — plugin errors, data corruption, Cowork failures, sync issues, and the user experience of failure. Includes recovery paths and silent failure detection.

> All `[FM NOTE]` blocks are additive suggestions. The original spec is untouched. Claude Code treats each note as an optional implementation detail or acceptance criterion.

---

## The Core Question This Audit Answers

The spec describes what happens when everything works. This audit describes what happens when it doesn't — and whether the user will know the difference. Silent failures are the worst kind for ADHD users: the system appears to work, behavior continues unchanged, and the damage (lost data, broken streaks, desynced points) is only discovered later when it's too late to fix.

---

## Failure Mode Inventory

### FM-01: Capture modal saves a note but the file write fails silently

**Scenario:** the user captures a thought. The modal closes, the confirmation toast fires ("Captured → Inbox"), but the file write fails due to a disk error, permissions issue, or vault sync conflict.

**Current spec behavior:** Unspecified. The toast fires on modal close, not on confirmed write.

**Risk:** High. This is a data loss scenario disguised as a success.

> **[FM NOTE 1]**  
> The confirmation toast must fire **only after the file write is confirmed successful.** Move the toast trigger to the `await vault.create()` callback, not to the modal dismiss handler. If the write fails, show an error toast instead: *"Capture failed — your text is saved in the draft buffer."* The draft buffer (already recommended in the psych audit) doubles as a failure recovery mechanism.

> **[FM NOTE 2]**  
> Write the capture text to a **temporary `_nexus/capture-buffer.md`** file first (append-only, one line per capture attempt with timestamp), then move it to `Inbox/` as a named file. This gives the user a recoverable record of every capture attempt even if the final file creation fails. The buffer file can be cleared weekly by the digest cron job after confirming all entries are present in Inbox or have been promoted.

---

### FM-02: `points.json` becomes corrupted or desynchronized

**Scenario:** Two habit log entries are written simultaneously (unlikely but possible with Obsidian sync), or a cron job writes to `points.json` while the plugin is also writing to it, producing a malformed JSON file.

**Current spec behavior:** Unspecified. `points.json` is written by Nexus Habits and read by Nexus Rewards and Cowork. No locking or validation is described.

**Risk:** High. A corrupted `points.json` breaks the entire reward system silently. the user logs habits, earns no points, sees no level progress, and doesn't know why.

> **[FM NOTE 3]**  
> Implement a **schema validation check on every read of `points.json`.** If the file fails validation, do not crash — display a yellow warning banner in the Nexus dashboard: *"Points data may be out of sync. Last verified: [date]."* Then attempt auto-repair from the habit log files (points are derivable from log entries, so reconstruction is possible).

> **[FM NOTE 4]**  
> Write `points.json` with an **atomic write pattern**: write to `points.json.tmp`, verify the file is valid JSON, then rename to `points.json`. This prevents a partial write from corrupting the live file.

> **[FM NOTE 5]**  
> Add a `_nexus/points-backup/` folder. Keep the last 7 daily snapshots of `points.json` automatically. Label them by date. This is the recovery path if auto-repair fails.

---

### FM-03: Cowork cron job fails silently

**Scenario:** The auto-linker or challenge injector cron job fails to run (Cowork app not open, API rate limit hit, network error) and the user has no idea. Notes go un-linked, challenges stop appearing, the weekly digest doesn't generate.

**Current spec behavior:** The spec mentions an autolink-log but does not specify what happens if the cron job itself fails to execute.

**Risk:** High. Silent cron failure is the most likely long-term failure mode. The system appears to work (Obsidian is fine, plugins are fine) but the automation layer has quietly stopped.

> **[FM NOTE 6]**  
> Add a **`_nexus/cowork-status.md`** file that each cron job updates with its last successful run timestamp and a brief status line. The Nexus sidebar should read this file on startup and display a soft warning if any cron job is more than 2× its expected interval overdue. E.g.: *"Auto-Linker hasn't run in 3 days — is Cowork open?"*

> **[FM NOTE 7]**  
> Each Cowork script should write a **"heartbeat" entry** to `cowork-status.md` at the start of execution (before any processing), and a "completed" entry at the end. If the heartbeat exists but the completed entry doesn't, the job crashed mid-run — which is a different failure mode than "never ran."

> **[FM NOTE 8]**  
> The weekly digest script should **check whether the auto-linker and challenge injector ran during the past week** and include a one-line status in the digest: *"Auto-Linker: ran 6 of 7 days. Challenge Injector: ran 3 times."* the user deserves to know his automation health at a glance.

---

### FM-04: A Cowork script modifies the wrong notes

**Scenario:** The auto-linker inserts a wikilink into a note where it doesn't belong — a false positive connection, or a link inserted in the middle of a sentence rather than at a natural break point.

**Current spec behavior:** Cowork writes directly to vault files. The autolink-log records changes. No undo mechanism is specified.

**Risk:** Medium. Wrong links are annoying but not catastrophic. However, ADHD users may not notice subtle insertions for days, by which point manual correction feels like extra work — and that friction erodes trust in the automation.

> **[FM NOTE 9]**  
> Add a **24-hour review window** mechanism: all auto-linker changes are written to a `_nexus/pending-links.md` staging file first, not directly to notes. A sidebar notification appears: *"Cowork found 4 new connections — review them? →"* the user can approve all, approve individually, or reject. After 24 hours with no action, changes are auto-applied. This preserves automation convenience while giving the user control.  
>  
> *Note: this changes the auto-linker from "write directly" to "stage then commit" — a meaningful spec change. Flag for the user's approval before implementing.*

> **[FM NOTE 10]**  
> Regardless of the above, the autolink-log must record the **exact before/after diff** for every change, not just a description. E.g.: `Added [[Hayek]] to line 14 of Concepts/Spontaneous-Order.md`. This makes manual reversal possible without hunting through the note.

---

### FM-05: The challenge injector injects a challenge into a note the user is actively editing

**Scenario:** the user is writing in a Concepts note. The challenge injector cron runs mid-session and appends a `### Challenge` section. Obsidian detects an external file change and prompts the user to reload — or silently overwrites his unsaved changes depending on sync settings.

**Current spec behavior:** Unspecified. The injector writes directly to vault files.

**Risk:** Medium. Losing edits mid-session is a high-frustration event that could cause the user to distrust or disable the automation.

> **[FM NOTE 11]**  
> The challenge injector should **check whether the target file is currently open in Obsidian** before writing. Obsidian's API exposes `app.workspace.getActiveFile()` and the list of open leaves. If the target note is open, skip it in this run and retry next cycle.

---

### FM-06: Vault sync conflicts (iCloud, Obsidian Sync, Dropbox)

**Scenario:** the user uses Obsidian on both desktop and mobile (the spec mentions mobile support). Sync conflicts can create duplicate files (e.g. `note.md` and `note (conflicted copy).md`) or corrupt frontmatter.

**Current spec behavior:** No mention of sync conflict handling.

**Risk:** Medium for most users, potentially High for the user if he actively uses mobile capture.

> **[FM NOTE 12]**  
> Add a **conflict detection scan** to the Nexus Core startup routine. Check `Inbox/` for files matching the pattern `* (conflicted copy)*` or `* (1).md` and surface them in the Inbox view with a distinct visual indicator: *"Conflict — review manually."* Do not auto-merge. Do not auto-delete. Surface and defer to the user.

---

### FM-07: Plugin update breaks existing data

**Scenario:** A Nexus plugin update changes the schema of `points.json`, the frontmatter fields of note templates, or the folder structure — and existing data silently becomes incompatible.

**Current spec behavior:** No migration strategy described.

**Risk:** Low at launch, High over time as the plugin evolves.

> **[FM NOTE 13]**  
> Add a **`schemaVersion` field to `points.json`** and all Nexus-generated frontmatter from day one. When the plugin loads, compare the schema version of existing data against the plugin's expected version. If they differ, run a migration script or display a clear upgrade notice before proceeding. Never silently read data of an unknown schema version.

> **[FM NOTE 14]**  
> Write a **MIGRATION.md** document alongside CHANGELOG.md for each plugin. Each version entry should specify: what data changed, what the migration path is, and whether it is automatic or manual. This is a low-cost habit that prevents high-cost surprises.

---

### FM-08: The Private folder exclusion fails

**Scenario:** A code change, refactor, or third-party dependency introduces a path that bypasses the `PRIVATE_FOLDER` constant check — and a Private note is read, indexed, or sent to the Cowork API.

**Current spec behavior:** The constant is defined and checked in every filesystem operation. But there is no test that verifies this at runtime.

**Risk:** Critical. This is not a data loss scenario — it's a privacy violation. It would destroy the user's trust in the system entirely.

> **[FM NOTE 15]**  
> Add an **automated test suite entry specifically for Private folder exclusion.** The test should: create a dummy note in `Private/test-private.md`, run every filesystem operation that exists in the codebase, and assert that the dummy note was never read, modified, or passed to any external call. This test must run in CI on every PR. The spec already calls for PR review of this — the test makes review objective, not subjective.

> **[FM NOTE 16]**  
> Add a **runtime canary mechanism**: place a file `Private/_canary.md` with known content at vault setup. Periodically verify this file has not been modified by any Nexus process. If its hash changes, trigger an immediate error state and halt all AI-touching operations. This is defense in depth.

---

## Summary Table

| ID | Failure Mode | Risk | Primary Fix |
|----|-------------|------|-------------|
| FM-01 | Capture write fails silently | High | Toast fires on confirmed write; draft buffer |
| FM-02 | `points.json` corruption | High | Atomic writes; schema validation; 7-day backups |
| FM-03 | Cowork cron fails silently | High | `cowork-status.md` heartbeat; sidebar warning |
| FM-04 | Auto-linker inserts wrong links | Medium | 24-hour staging review window |
| FM-05 | Challenge injector hits open file | Medium | Check open files before writing |
| FM-06 | Vault sync conflicts | Medium | Conflict detection in Inbox view |
| FM-07 | Plugin update breaks data schema | Low→High | `schemaVersion` field; MIGRATION.md |
| FM-08 | Private folder exclusion bypassed | Critical | Automated test; runtime canary file |
