# Nexus — Psychological Audit for ADHD & Motivation
**Auditor Role:** Clinical Psychologist, ADHD & Motivation Systems  
**Subject:** the user (personal build)  
**Format:** Inline annotations marked `[PSY NOTE]` throughout the original plan. Engineer-actionable. Nothing in the original plan is removed or changed.

> All `[PSY NOTE]` blocks are additive suggestions only. The original spec is untouched. An engineer (Claude Code) can treat each note as an optional implementation detail or acceptance criterion.

---

You are building a suite of three Obsidian community plugins called **Nexus** plus a Cowork automation layer. This is a personal knowledge management and habit tracking system. Read this entire document before writing a single line of code.

---

## Workspace Setup

Create the following folder structure. This is your workspace root:

```
nexus/
├── nexus-core/
├── nexus-habits/
├── nexus-rewards/
├── docs/
└── cowork/
```

Each plugin folder will symlink into the user's Obsidian vault at `.obsidian/plugins/` for live testing. Never edit files inside the vault directly. The vault is the runtime environment, not the workspace.

---

## Core Philosophy

This suite adds reward loops, AI automation, and habit structure to Obsidian. It does not replace anything Obsidian already does. Every feature must pass this test: *does this do something Obsidian's core cannot do?* If not, it does not belong here. Use Obsidian's API to call native functionality — never rebuild it.

---

## Plugin 1 — Nexus Core

This is the foundation. Build this first. Every other plugin depends on it.

### Capture

- Global hotkey opens a floating capture modal from anywhere in Obsidian
- User types a thought, hits enter, it lands in `Inbox/` as a timestamped markdown file
- No naming, no filing, no friction
- Works identically on Obsidian mobile

> **[PSY NOTE — Capture Modal]**
> The zero-friction capture is the single most important ADHD feature in this entire suite. Protect it at all costs during development. Specific engineering additions:
>
> 1. **Auto-focus the text field the instant the modal opens.** No click required. ADHD users will abandon a modal if they have to click to start typing. This must be tested explicitly.
> 2. **The modal must open in under 150ms.** If it lags, the thought is gone. Benchmark this on a large vault.
> 3. **Add a character counter** (e.g. `47 chars`) displayed faintly in the modal corner. ADHD brains often feel uncertain about whether they've said "enough." A counter gives closure without adding friction.
> 4. **Preserve the draft.** If the user hits `Escape` or clicks away accidentally, the typed text must survive in a temp buffer and re-appear when they reopen the modal in the same session. Losing a half-typed thought mid-capture is one of the worst experiences for ADHD users — it feels like a punishment for trying.
> 5. **Confirmation feedback:** After hitting Enter, display a brief non-blocking toast: *"Captured → Inbox"* with a checkmark. Takes 300ms to show, auto-dismisses in 1.5 seconds. ADHD brains need the loop closed immediately.

### Inbox View

- Dedicated sidebar view showing all notes in `Inbox/` as a queue
- Each note has three actions: Promote (move to a named page), Link (attach to existing note), Discard
- This is the user's daily processing ritual — 10-15 minutes, user-driven, never automated

> **[PSY NOTE — Inbox View]**
>
> 1. **Show inbox count in the sidebar icon badge** (e.g. a small red number like email unread counts). ADHD users respond to visual urgency cues. An empty badge is its own satisfying reward.
> 2. **Show the oldest note first**, not the newest. ADHD users will perpetually process the recent items and ignore the old ones. Reversing the default queue prevents the inbox from becoming an archaelogical layer cake.
> 3. **One note at a time mode (optional toggle).** Seeing 47 inbox items simultaneously triggers overwhelm and avoidance. Consider a "focus mode" that shows only the top item with a counter ("1 of 47") and hides the rest. The user processes one, it disappears, the next appears. This dramatically reduces the perceived task size, which is the primary avoidance trigger for ADHD.
> 4. **Time estimate display.** Show a faint label under the inbox count: *"~8 min to clear"* (calculated as count × 30 seconds). This reduces time blindness, which is a core ADHD deficit. the user knows he's not looking at an infinite task.
> 5. **Discard should ask for a single-word reason (optional, skippable).** Not as friction, but as a micro-reflection: *"Why discarding? (junk / duplicate / wrong time / skip)"* — four quick buttons. This prevents the psychological cost of discarding feeling like deletion. The user can reclassify it as "wrong time" rather than "trash." Reduces guilt-avoidance loops around the Discard action.

### Note Templates

Three hardcoded note types. All others are freeform markdown:

- `Sources/` — literature notes. Fields: title, author, date started, date finished, key arguments, personal reaction, raw highlights
- `Concepts/` — idea pages. Fields: concept name, one-line definition, connected sources, open questions
- `Private/` — black box folder. A toggle in any note header instantly moves that note here. See privacy rules below.

> **[PSY NOTE — Note Templates]**
>
> 1. **Pre-fill "date started" automatically.** Never make the user fill in a date he knows but has to type. The cost is invisible but real — ADHD users will skip fields that require lookup, leaving permanent gaps.
> 2. **Show only the next unfilled field at a time** (optional progressive disclosure mode). A blank Sources note with 7 empty fields is paralyzing. Consider a template wizard that shows one field, lets the user fill or skip, then advances. The total work is identical but the perceived load drops dramatically.
> 3. **The "open questions" field in Concepts should have a placeholder prompt.** E.g. *"What would change your mind about this?"* or *"What's the thing you still don't understand?"* ADHD users leave fields blank not from laziness but from not knowing how to start. A prompt collapses the blank page effect.
> 4. **Sources: make "key arguments" a bulleted list by default, pre-populated with 3 placeholder bullets.** The visual structure gives the user a scaffold to react to rather than a blank field to originate.

### Random Past Note Button

- Persistent button in the left sidebar
- Pulls a completely random note from anywhere outside `Private/` and `Inbox/`
- Opens it in a new pane
- Pure random — no algorithm, no weighting. Slot machine behavior is intentional.

> **[PSY NOTE — Random Note Button]**
>
> 1. **This is psychologically perfect as designed.** Variable ratio reward schedules (slot machines) are the most dopamine-productive reinforcement pattern known. Do not add weighting, recency bias, or "smart" selection. Protect the purity of this feature against future feature creep.
> 2. **Add a tiny animation on press.** A brief shuffle/spin effect (100ms, CSS only) before the note opens amplifies the slot machine effect. The anticipation window matters for dopamine.
> 3. **After the note opens, show a faint prompt at the top of the pane:** *"Anything to add or link? ↗"* — `sendPrompt`-style. ADHD users often revisit old notes and have new thoughts but don't act because acting feels like a new task. A prompt collapses the task initiation barrier.

### Privacy Contract — Non-Negotiable

The `Private/` folder is a hard exclusion at the code level. The plugin must never read, send, index, or process any file inside `Private/`. This exclusion must be implemented as a named constant at the top of every file that touches the filesystem:

```typescript
const PRIVATE_FOLDER = "Private";
```

Every filesystem operation must check against this constant before executing. This will be reviewed in every PR.

> **[PSY NOTE — Privacy Contract]**
>
> 1. **This is also a psychological safety feature, not only a security one.** For ADHD users, especially those who also experience anxiety or rejection sensitivity (RSD — Rejection Sensitive Dysphoria, extremely common ADHD comorbidity), the knowledge that one folder is completely opaque to AI is a prerequisite for trusting the system. If the user isn't certain Private is truly private, he will unconsciously sanitize everything he writes everywhere. That kills the utility of the entire vault.
> 2. **Consider adding a visible indicator in the UI** — a small lock icon on the `Private/` folder label in the sidebar, and a persistent colored banner at the top of any note inside `Private/`: *"This note is private. Nexus and Cowork cannot read it."* This is not redundant — it provides the psychological reassurance that makes the system feel safe to use uninhibitedly.

---

## Plugin 2 — Nexus Habits

Depends on Nexus Core. Build reading first, then the custom habit pipeline, then points.

### Reading (hardcoded, first-class)

Each reading session logs:
- Source (wikilink to a `Sources/` note)
- Date and duration
- Pages or sections covered
- Quality rating 1-5
- One-line takeaway
- Optional extended notes

Reading sessions accumulate against their source note. The source note displays: total time spent, sessions completed, progress toward a page-count goal if one is set.

> **[PSY NOTE — Reading Logging]**
>
> 1. **Duration: use a start/stop timer button, not a text field.** ADHD users are terrible at estimating how long they spent reading. If logging duration requires a number, the number will be wrong, skipped, or guessed — and consistently wrong data erodes trust in the system. A "Start Reading" button that timestamps on press, and "Done" that calculates the duration automatically, removes both friction and inaccuracy.
> 2. **"Pages or sections covered" should accept fuzzy input.** Don't require page numbers. Accept entries like "Chapter 3" or "the section on Hayek" or "pp. 45-67." ADHD users will skip logging if the format feels rigid. Store it as plain text, not a structured range.
> 3. **Quality rating: make it a 5-star tap, not a text field or dropdown.** Zero friction. Pre-selected to 3 by default so the user can skip it entirely without leaving it blank.
> 4. **The one-line takeaway is the highest-value field in the whole logging form.** Consider making it the *only required field* — the rest optional. If logging a session costs more effort than the session felt good, ADHD users will stop logging. One sentence captures 80% of the value.
> 5. **Add a "same source as last time" shortcut.** Most reading streaks involve the same book for days or weeks. Making the user search for the wikilink every session adds cumulative friction. A "Continue last source" button at the top of the logging modal eliminates this.

### Custom Habits (flexible pipeline)

User creates a habit by defining:
- Name
- Tracking type: session-based, goal-based, or both
- Unit (reps, minutes, pages, times — any string)
- Optional goal: target value, cadence (daily / weekly / monthly / total)
- Optional supporting doc template

Each log entry captures:
- Date and duration (if session-based)
- Value logged
- Quality/effort rating 1-5
- Optional notes or attached document link

> **[PSY NOTE — Custom Habits]**
>
> 1. **Habit creation should be a wizard, not a form.** A single-screen form with 8 fields triggers the ADHD blank-page freeze. Step the user through: *Name → What are you tracking? → How will you measure it? → Set a goal? (optional) → Done.* Five steps, one decision per step.
> 2. **Pre-built habit templates to get started faster.** E.g. "Reading," "Exercise," "Writing," "Study session," "Journaling." Each pre-fills sensible defaults. ADHD users will skip habit creation entirely if it's effortful — but they'll happily modify a template. This is a task initiation hack.
> 3. **Cadence default: weekly, not daily.** Daily habits are the #1 cause of habit-app abandonment in ADHD users. Daily streaks break, guilt accumulates, the app gets deleted. Weekly cadence is more forgiving and still provides structure. Let the user choose daily if he wants it, but nudge toward weekly by making it the default.
> 4. **Log entry: add a "quick log" path.** One tap logs the habit with defaults (current time, last duration, last quality rating). No fields required. For someone in an ADHD flow state who wants to log and get back to what they were doing, this is the difference between logging and not logging.
> 5. **Show "last logged X days ago" prominently in the habit list.** Not as a guilt mechanism — as a temporal orientation cue. ADHD time blindness makes it genuinely difficult to know whether you logged yesterday or four days ago. Accurate time awareness is prerequisite to intentional behavior.

### Points System

- Every log entry earns base points: `duration × quality rating`
- Bonus points for: hitting a session personal best, completing a goal, consecutive day streak
- Streak bonus is non-punishing: missing a day pauses the multiplier, it does not reset
- Points feed into Nexus Rewards via a shared data file at `_nexus/points.json`

> **[PSY NOTE — Points System]**
>
> 1. **The non-punishing streak is one of the best design decisions in this spec. Protect it.** Many habit apps are unusable for ADHD users specifically because of streak resets. The "pause, don't reset" model is psychologically aligned with how ADHD actually works — effort is irregular, not absent.
> 2. **Show points earned immediately after logging, in the log confirmation toast.** E.g. *"+47 points earned (×1.3 streak bonus)"* Don't make the user navigate to a dashboard to see the reward. Immediate feedback is essential — ADHD brains have a much shorter delay-of-gratification window than neurotypical brains.
> 3. **Add a small "why did I earn this?" tooltip on point displays.** ADHD users benefit from understanding the connection between action and reward. "47 points = 23 min × quality 4 (rounded) + 5 streak bonus." Transparency strengthens the motivation loop.
> 4. **Consider a "minimum viable log" that still earns a small base point.** E.g. logging a session with zero duration and quality 1 earns 5 points. The goal is to reward *showing up to log at all* — the behavioral act of returning to the system. This prevents the "I missed two days so now I'll never log again" spiral that is extremely common with ADHD and habit apps.

---

## Plugin 3 — Nexus Rewards

Depends on Nexus Core and Nexus Habits. Build this last. This plugin only reads data — it never writes to Core or Habits files.

### Progress Bars

- Per-source reading progress: pages read / total pages
- Per-habit goal progress: logged value / target
- Per-concept completeness: connected sources / a soft target the user sets
- Displayed in a dedicated Nexus dashboard view

> **[PSY NOTE — Progress Bars]**
>
> 1. **Show progress bars in the sidebar, not only on the dashboard.** ADHD users won't navigate to a dashboard regularly. Persistent ambient progress indicators that the user can see during normal Obsidian use provide motivation without requiring intentional engagement.
> 2. **Never show a 0% progress bar.** Starting at zero is demotivating. Consider starting all bars at a small visual baseline (5-10% filled) to represent the act of creation itself. Psychologically, "just started" feels better than "empty." This is a known onboarding trick in gamification.
> 3. **For reading progress specifically: calculate and show "sessions at this pace to finish."** E.g. *"At your current pace: ~6 more sessions."* This addresses ADHD time blindness and converts abstract progress into a concrete, manageable number.

### Knowledge Graph View

- Visual graph of all `Concepts/` and `Sources/` notes and their `[[links]]`
- Updates live as Cowork inserts new links
- Watching it grow is intentional reward

> **[PSY NOTE — Knowledge Graph]**
>
> 1. **This feature is psychologically powerful for the user specifically.** Systems-level thinkers with ADHD often have an unusually strong response to seeing their mental model made visual. The graph is not just a reward — it's a cognitive aid that makes the structure of knowledge feel real and navigable.
> 2. **Highlight newly added nodes/links in amber for 24 hours** after Cowork inserts them. This creates a "what did Cowork do since yesterday?" game that encourages daily check-ins without making them mandatory.
> 3. **Add a graph growth stat to the sidebar:** *"47 nodes, 134 links."* Simple counters. ADHD brains love watching small numbers grow. This is effort-free engagement.

### Celebratory Moments

- Confetti animation triggers on: finishing a source, hitting a goal, leveling up
- Optional subtle sound (off by default)
- Never triggered by small actions — reserved for genuine completions only

> **[PSY NOTE — Celebratory Moments]**
>
> 1. **The restraint here is exactly right for ADHD.** Overusing celebration (celebrating every log entry) creates habituation — the brain stops responding. Reserving it for genuine completions maintains the dopamine spike. Do not weaken this constraint.
> 2. **Make the animation full-screen and unskippable for 2 seconds.** ADHD users minimize or dismiss things before experiencing them. A brief forced pause to receive the reward is actually respectful of the brain's need to register the moment. It can be skipped after 2 seconds with a single keypress.
> 3. **Add a "you did this" label during the celebration.** Not generic — specific: *"You finished The Road to Serfdom. 4 sessions, 3.5 hours."* Seeing the concrete achievement labeled makes it episodically memorable, which matters for motivation continuity in ADHD brains that often don't carry forward a felt sense of past accomplishment.

### Invisible Milestone System

Milestones are never shown to the user in advance. The following are baked in at launch:

- First 10 notes captured
- First concept with 3 sources linked
- 7 consecutive days of any habit
- 50 total reading sessions
- First note challenged by Cowork
- 100 points earned
- First private note created
- First random note button press
- First inbox fully cleared

When a milestone is hit: full-screen animation triggers, milestone name is revealed for the first time, bonus points are awarded. The user never knows what threshold they are approaching. This variable reward mechanism is the core dopamine loop — protect it.

> **[PSY NOTE — Invisible Milestone System]**
>
> 1. **This is the most neurologically sophisticated feature in the spec.** Variable ratio reinforcement — unpredictable reward intervals — produces the highest and most persistent rates of behavior. This is the exact mechanism slot machines use, and it is maximally effective for ADHD dopamine systems. Protect this against any future pressure to "show upcoming milestones" or "let the user see progress toward the next one." Revealing the threshold destroys the mechanism.
> 2. **Add a milestone log** — a private, past-only record: *"Milestones you've unlocked."* The user cannot see what's ahead, only what they've earned. This gives the collection/achievement satisfaction without undermining the surprise. Think: a stamp book that only shows earned stamps.
> 3. **Space the early milestones densely.** The first 10 captures and the first random note press are very early events. This is correct — early wins prevent dropout, which is when ADHD users are most vulnerable (novelty has faded, habit hasn't formed). Consider adding 2-3 more ultra-early milestones: first inbox item processed, first concept created, first habit logged.
> 4. **The "first inbox fully cleared" milestone is psychologically important.** Clearing an inbox is a completion, and ADHD brains rarely get to experience completion. Celebrate it disproportionately hard — biggest confetti, most dramatic animation.
> 5. **Re-trigger milestones at scaled thresholds without announcing the scale.** E.g. the "10 notes" milestone eventually becomes "100 notes" (unannounced). the user will be surprised again. This is the correct implementation of a progression system for variable reward.

### Levels

- Points accumulate into levels with no cap
- Level names are intellectual/academic themed (Autodidact → Scholar → Theorist → Polymath — extend from there)
- Each level-up triggers a celebratory moment
- Current level and points always visible in the sidebar

> **[PSY NOTE — Levels]**
>
> 1. **Make early level-up thresholds very low.** ADHD brains need early wins. If it takes 500 points to hit Level 2, most users won't see a level-up in the first week and will disengage. Suggested curve: Level 1 → 2 at 50 points, 2 → 3 at 150, 3 → 4 at 300, then steepen. The first level-up should happen in the first session.
> 2. **Show "X points to next level" in the sidebar** but display it as a completion: *"47 more to Scholar."* Frame it as "almost there" rather than "you need X." Subtle, but the framing affects motivation.
> 3. **The level names should feel earned, not arbitrary.** Consider brief flavor text that unlocks with each level: a one-sentence description of what that title means intellectually. This gives ADHD users a narrative thread to follow, which sustains motivation better than abstract number progression.
> 4. **No level-down, ever.** Points can only increase. This is not in the spec but should be explicitly coded as a constraint. Even if it's never triggered, the psychological security of knowing a bad week can't take away your level is meaningful for ADHD users who fear failure cascades.

---

## Cowork Automation Layer

Cowork runs on the Claude desktop app. It reads and writes directly to the Obsidian vault folder. Both cron jobs must have `Private/` hardcoded as an excluded path — this is a second enforcement layer on top of the plugin-level exclusion.

### Cron Job 1 — Auto-Linker (runs daily)

- Reads all notes in `Concepts/` and `Sources/`
- Identifies thematic connections not already linked
- Inserts `[[wikilinks]]` directly into the markdown files
- Never reads or writes `Private/`
- Appends a log entry to `_nexus/autolink-log.md` describing every change made

> **[PSY NOTE — Auto-Linker]**
>
> 1. **Write the autolink-log in plain, mildly enthusiastic English.** Not a dry change log. E.g. *"Found a connection between your Hayek concept note and the Sowell reading — linked them."* This makes checking the log feel like reading a collaborator's notes, not a system audit. ADHD users will actually read it.
> 2. **Cap the auto-linker to a maximum of 5-7 new links per run.** Too many changes at once dilutes the sense that each connection is meaningful. A small number of well-chosen links is more motivating than 40 that feel automated.
> 3. **Show a sidebar notification: "Cowork added 3 links last night →"** linking to the autolink-log entry. Creates the "what did it find?" curiosity loop that drives daily check-in without requiring it.

### Cron Job 2 — Challenge Injector (runs every 2-3 days)

- Reads `Concepts/` notes only
- Identifies notes that are complex, make strong claims, or are intellectually polarizing
- Injects one bolded question under a `### Challenge` heading at the bottom of qualifying notes
- Question must be answerable using existing notes in the vault but genuinely difficult
- Never re-challenges a note that already has an unanswered `### Challenge` section
- Never reads or writes `Private/`

> **[PSY NOTE — Challenge Injector]**
>
> 1. **This is one of the best features in the spec for the user specifically.** He's drawn to high-abstraction intellectual work and has strong opinions. A well-crafted challenge question will feel like a direct intellectual provocation — which is exactly the kind of task ADHD hyperfocus attaches to. The challenge must be genuinely hard, not rhetorical.
> 2. **Add a visible "Challenges unanswered: 3" counter to the sidebar.** ADHD users respond to incomplete loops — Zeigarnik effect. An unanswered question counter creates productive cognitive discomfort that motivates engagement without demanding it.
> 3. **When the user answers a challenge (adds text under the `### Challenge` section), trigger a small but distinct celebratory moment.** Not confetti-level — a subtle pulse animation or brief accent color flash on the note icon. Answering challenges should feel rewarding even before any milestone triggers.
> 4. **The questions should be written in second person, direct address.** *"You argue X — but what happens to your model if Y is true?"* Not *"Consider whether..."* — that's passive. Direct challenge language activates the ADHD competitive/debate instinct.

### Cron Job 3 — Weekly Digest (runs every Sunday)

- Reads activity from `_nexus/points.json`, `_nexus/autolink-log.md`, and all habit logs from the past 7 days
- Generates a new note at `_nexus/weekly/YYYY-MM-DD.md`
- Digest contains: notes captured, connections formed, habits logged, challenge questions answered, milestone hits, current level and points
- Written in plain readable prose, not a data dump

> **[PSY NOTE — Weekly Digest]**
>
> 1. **Open the digest with the user's single best moment of the week.** E.g. *"This week's highlight: you finished The Road to Serfdom."* One sentence, first thing. ADHD users need the emotional hook before the data. If the digest starts with numbers, it will be skimmed or closed.
> 2. **Include a "momentum" summary sentence.** E.g. *"You're in the middle of a 5-day reading streak — don't let Sunday be the break."* Temporal awareness and mild urgency, but framed positively.
> 3. **End the digest with a single suggested action for next week.** Not a list — one thing. E.g. *"You have 2 unanswered challenges. Pick one."* ADHD brains do badly with open-ended planning but respond well to single concrete next steps. One action per digest, max.
> 4. **Show the digest as a notification on Obsidian startup Sunday morning.** Don't make the user remember to check `_nexus/weekly/`. The note should exist AND a toast/banner should appear: *"Your Sunday digest is ready →"* A note the user doesn't know exists doesn't help.

---

## Documentation

*(No psychological notes on documentation structure — engineering concern only.)*

---

## What Not To Build

Do not build: a markdown editor, a file explorer, a graph view (use Obsidian's), keyword search (use Obsidian's), a sync system, authentication, or a web server. If Obsidian already does it, use its API.

> **[PSY NOTE — Scope Constraint]**
>
> 1. **Add to this list: do not build a "recommended habits" feature or any AI-driven nudging toward specific habits.** For ADHD users, external prescription of what to do is demotivating and often triggers reactance (the psychological need to do the opposite of what you're told). The system must feel self-directed. Cowork's role is to reveal connections and pose questions, not to manage the user's behavior.
> 2. **Do not build a "you haven't logged in X days" notification.** Guilt-based nudges are the most common reason ADHD users abandon habit systems. The system should welcome the user back when he returns, not punish him for leaving. Any re-engagement prompt must be positive: *"Welcome back — you have 3 inbox items."* Never: *"You haven't logged a session in 5 days."*

---

## Summary: Top 5 ADHD-Critical Engineering Priorities

These are the highest-leverage changes across the entire spec, ranked by psychological impact:

| Priority | Feature | Why It Matters |
|----------|---------|----------------|
| 1 | Capture modal: auto-focus + draft preservation | Losing a thought on capture is the system's cardinal failure |
| 2 | Reading log: start/stop timer button | Duration accuracy and friction reduction in the highest-frequency action |
| 3 | Inbox: one-at-a-time mode + time estimate | Overwhelm is the primary ADHD avoidance trigger |
| 4 | Immediate point toast after logging | ADHD delay-of-gratification window is narrow — close the loop instantly |
| 5 | No guilt nudges, ever | The system must be safe to return to after any absence — shame kills habit apps |

---

*Audit complete. All suggestions are additive. The original spec is sound and unusually well-suited to ADHD reward psychology — particularly the invisible milestones, non-punishing streaks, and variable reward random note button. The notes above refine the edges.*
