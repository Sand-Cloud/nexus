# Audit 03 — Onboarding
**Auditor Role:** Behavioral Designer / ADHD Onboarding Specialist  
**Subject:** the user (personal build)  
**Scope:** The first 72 hours of using Nexus. Feature visibility, first-session experience, progressive disclosure of system complexity, and the critical window before habit formation occurs.

> All `[OB NOTE]` blocks are additive suggestions. The original spec is untouched. Claude Code treats each note as an optional implementation detail or acceptance criterion.

---

## The Core Question This Audit Answers

ADHD users abandon new systems during the **novelty-to-habit gap** — after the initial excitement fades but before the system has become automatic. For a tool like Nexus, that window is roughly days 1–7. This audit designs for that window specifically. The goal is not to teach the user every feature — it's to get him through enough successful micro-interactions that the system becomes load-bearing before the novelty wears off.

---

## Current Onboarding State (from spec)

The spec provides SETUP.md with 14 installation steps. After that, it says: *"Capture your first note and confirm it lands in Inbox/."* That is where the onboarding specification ends.

There is no spec for:
- What the user sees when he opens Obsidian for the first time with Nexus active
- Which features are visible on day one vs. discovered later
- How he learns what each plugin does
- What the first habit log flow looks like
- How the reward system introduces itself

This is the largest unspecified surface in the entire project.

---

## Audit Findings

### 1. Day Zero: First launch after installation

**Problem:** the user completes the 14 SETUP.md steps and opens Obsidian. He sees his (presumably existing) vault with three new sidebar icons and an empty `_nexus/` folder. There is no guidance on where to start or what the system expects of him.

> **[OB NOTE 1]**  
> On first launch (detected by absence of `_nexus/onboarding-complete` flag), trigger a **welcome modal** — not a tutorial, not a wizard, just a single screen:  
>  
> *"Nexus is ready. Here's your one job for today: capture a thought. Press [hotkey] from anywhere."*  
>  
> One instruction. One action. No overview of features. Close the modal automatically after the first capture is confirmed. This is the entire day-zero onboarding.

> **[OB NOTE 2]**  
> Create the `_nexus/onboarding-complete` file after the first capture. This file doubles as an audit trail of when the user first engaged with each feature — useful for debugging and for the user's own curiosity later.

---

### 2. Feature Visibility Problem

**Problem:** All three plugins activate simultaneously on install. the user sees capture, inbox, habits, reading log, progress bars, knowledge graph, and levels all at once. This is the entire system presented at full complexity before he has used any of it.

For an ADHD brain encountering a new tool, this triggers one of two failure modes: (a) hyperfocus on exploring every feature and building nothing, or (b) overwhelm and avoidance.

> **[OB NOTE 3]**  
> Implement a **progressive feature reveal schedule.** Features unlock based on usage milestones, not time. Suggested sequence:  
>
> - **Day 0 (install):** Capture modal only. Inbox view visible but empty.  
> - **After first 3 captures:** Inbox processing actions unlock (Promote, Link, Discard).  
> - **After first Inbox clear:** Reading log unlocks. A tooltip appears on the habits sidebar icon: *"New: log your first reading session."*  
> - **After first reading log:** Custom habits unlock.  
> - **After first habit logged:** Points and level display activate in sidebar.  
> - **After level 2:** Knowledge graph view unlocks.  
> - **After first milestone hit:** Rewards dashboard fully unlocks.  
>  
> At each unlock, show one contextual tooltip only — not a notification, not a modal. A single sentence attached to the newly visible element.

> **[OB NOTE 4]**  
> This progressive reveal system should be **skippable in settings**: a toggle labeled *"Show all features immediately."* the user may want full access from day one on a reinstall or after reading the spec. The default is progressive; the override is always available.

---

### 3. The First Inbox Processing Session

**Problem:** the user has captured 3-5 things. He opens the Inbox. He sees the three actions (Promote, Link, Discard) but has no mental model for what Promote means, where promoted notes go, or what the difference between Promote and Link is.

> **[OB NOTE 5]**  
> On the **first Inbox open** (detected by absence of any previously processed notes), display a single persistent tooltip on the first inbox item:  
>  
> *"Promote → turns this into a Source or Concept note. Link → attaches it to a note you already have. Discard → removes it from the queue."*  
>  
> Dismiss on first action taken. Never show again.

> **[OB NOTE 6]**  
> The **first Promote action** should pre-select "Concept" as the type, pre-fill the name from the first line of the capture, and show the user the resulting note immediately after creation — open it in a pane. This closes the loop: he sees where the note went and what it looks like. Without this, Promote is an abstract action that disappears into the void.

---

### 4. The First Reading Log Session

**Problem:** The reading log is the most form-heavy feature in the system. Encountering it for the first time without context produces form paralysis.

> **[OB NOTE 7]**  
> On **first reading log open**, auto-populate a demo entry with placeholder text:  
>  
> - Source: *[search your Sources notes]*  
> - Duration: *[press Start when you begin reading]*  
> - Pages covered: *[e.g. "Chapter 1" or "pp. 1-30"]*  
> - Quality: ★★★ (pre-selected 3)  
> - Takeaway: *[one sentence: what was the main idea?]*  
>  
> Placeholders collapse as the user types. This is a scaffold, not a tutorial.

> **[OB NOTE 8]**  
> Show a **"Sources/ is empty — create one first?"** prompt if the user opens the reading log before creating any Source notes. With a single button: *"Create a Source note now →"* that opens the Source template directly. Don't make him figure out the sequence himself.

---

### 5. The First Habit Creation

**Problem:** The spec describes a flexible, powerful habit creation system. The first-time experience of this is a multi-field form that requires the user to understand concepts (session-based vs. goal-based, cadence, unit) before he's seen a single habit log.

> **[OB NOTE 9]**  
> On **first Nexus Habits open**, show three pre-built starter habits with a *"Quick Add"* button each:  
>  
> - Reading (30 min/day, quality rating)  
> - Study session (45 min/day)  
> - Writing (any duration)  
>  
> These are suggestions, not locked-in. Below them: *"Or create a custom habit →"* for users who want to build from scratch. Most ADHD users will click Quick Add on one, log it, and feel good. That's the entire goal of the first session.

---

### 6. The First Points / Rewards Experience

**Problem:** The points system is invisible until the user has logged something. If the sidebar shows "0 points — Level 0" with empty progress bars, it is demotivating rather than inviting.

> **[OB NOTE 10]**  
> The **sidebar should show the level display only after the first points are earned.** Before that, show a single line in its place: *"Log anything to start earning points →"* This converts an empty state into a call to action rather than a reminder of emptiness.

> **[OB NOTE 11]**  
> The **first points earned** (from the first habit log) should trigger an outsized reaction — more dramatic than subsequent point toasts. Something like a brief sidebar animation and: *"+12 points — you're on the board. Welcome to Nexus."* This moment should feel like a game starting, not like a number incrementing.

---

### 7. The 72-Hour Drop-off Risk

**Problem:** The biggest onboarding risk is not confusion — it's completion without return. the user installs the system, captures a few things, feels satisfied, and doesn't open it again for four days. By then the habit hasn't formed and the system feels foreign again.

> **[OB NOTE 12]**  
> Do **not** build a "come back" notification or nudge (see psych audit notes on guilt mechanics). Instead, build for **re-entry experience**: when the user opens Obsidian after a gap, show a gentle welcome-back state in the sidebar. E.g.: *"3 things in Inbox. 1 new challenge. Welcome back."* Positive, informative, not time-stamped. No mention of how long he was gone.

> **[OB NOTE 13]**  
> The **Inbox badge count** (recommended in the psych audit) is the most effective passive re-engagement mechanism available. A number that needs to go down is a pull, not a push. Make sure this is implemented from day one.

---

### 8. Cowork Introduction

**Problem:** Cowork is a separate application with a separate setup process. the user completes Obsidian setup, starts using Nexus, and then at some point has to go configure a separate app and grant filesystem access. The spec puts this at SETUP.md steps 8-14, which means it's during initial installation — before the user has context for why Cowork matters.

> **[OB NOTE 14]**  
> Separate Cowork setup into its own **"Phase 2" SETUP section** with a clear header: *"Optional: Enable AI Automation (do this after your first week)."* This serves two purposes: (1) it reduces the install-day cognitive load, and (2) it means the user sets up Cowork after he already has notes for it to work with. An auto-linker with 3 notes in the vault does nothing. An auto-linker with 30 notes is magical.

---

## Onboarding Timeline Summary

| Milestone | Trigger | What Unlocks |
|-----------|---------|-------------|
| Install | Plugin enabled | Capture modal only |
| First capture | File written to Inbox | Welcome modal dismisses |
| 3rd capture | File count | Inbox processing actions |
| First Inbox clear | All items processed | Reading log tab |
| First reading log | Session saved | Custom habits tab |
| First habit logged | Log entry created | Points + level sidebar |
| Level 2 | Points threshold | Knowledge graph view |
| First milestone hit | Event detection | Full Rewards dashboard |
| First week complete | 7 days since install | Suggest Cowork setup |
