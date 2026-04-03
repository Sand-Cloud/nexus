# How to Use Nexus

Nexus is a suite of three Obsidian plugins that add capture workflows, habit tracking, and a reward system to your vault.

---

## Capture a Thought

**Command:** `Nexus Core: Capture a thought` (recommended hotkey: `Ctrl+Shift+C`)

1. A modal opens with an optional title field and a text area.
2. Type your thought. The draft auto-saves every 300ms — if Obsidian crashes, your draft survives.
3. Press **Enter** or click **Submit**. The note is saved to your `Inbox/` folder.
4. If you leave the title blank, the file is named with a timestamp. If you provide a title, the file uses that name (easier to scan in the inbox later).

A confirmation toast appears only after the file is written to disk.

---

## Process Your Inbox

**Command:** `Nexus Core: Open inbox` (ribbon icon: inbox tray)

The inbox shows captured notes waiting to be processed. Two display modes:

- **Focus mode** (default): Shows one note at a time with a counter ("1 of 12") and a time estimate. Reduces decision fatigue.
- **List mode**: Shows all inbox items at once. Toggle in plugin settings.

For each inbox item, you have three actions:

### Promote
Turns a raw capture into a structured note. Three-step flow:

1. **Type** — Choose Concept, Source, Note, or Private. Defaults to Concept.
2. **Subfolder** (optional) — Group related concepts into notebooks (e.g., `Concepts/Philosophy/`).
3. **Title** — Pre-filled with the capture's filename. Edit as needed, then press Enter or click Go.

The promoted note gets a structured template with YAML frontmatter (including a slug and alias for linking). The original inbox file is deleted.

### Link
Appends the capture's content to an existing note as a blockquote. Useful when a thought belongs inside something you've already written. Opens a fuzzy search modal to pick the target note.

### Discard
Moves the capture to Obsidian's trash. Use when a thought no longer seems worth keeping.

---

## Log a Reading Session

**Command:** `Nexus Core: Log reading` (ribbon icon: book)

1. **Pick a source** — Search your Sources folder, or click "Continue last source" to resume.
2. **Start the timer** — Click Start to begin timing. The animated ring pulses while active. Click Stop when done. Duration is timer-only (no manual entry) to keep it honest.
3. **Pages read** — Fuzzy input accepts many formats: `45-67`, `pp. 12-30`, `Chapter 3`, or just `120`.
4. **Quality rating** — 5-star tap widget, defaults to 3.
5. **Takeaway** (required) — One sentence on what you got from this session. This is the only required field because it forces synthesis.
6. **Extended notes** (optional) — Longer reflections, quotes, or ideas.
7. Click **Submit** at the bottom. Points are awarded immediately.

---

## Log a Habit

**Command:** `Nexus Core: Log habit` (ribbon icon: check-circle)

1. **Pick a habit** — Shows all your habits with "last logged X days ago" indicators.
2. **Timer** — Optional; start/stop to track duration.
3. **Value** — The unit you defined (pages, minutes, reps, etc.).
4. **Quality** — 5-star rating.
5. **Notes** — Optional reflections.
6. Click **Submit**. Points are awarded.

### Create a New Habit

**Command:** `Nexus Core: Create habit`

A multi-step wizard walks you through:

1. **Name** — Type a name or pick from presets (Reading, Exercise, Writing, Study, Journaling).
2. **Type** — Duration-based or count-based.
3. **Unit** — What you're measuring (minutes, pages, reps, etc.).
4. **Goal** — Weekly target with a default cadence of weekly (not daily — less pressure).
5. **Confirm** — Review and save.

---

## Points System

Every logged session earns points. The formula rewards consistency and depth:

- **Base** = max(duration x quality, 5) — minimum 5 points for any activity
- **Streak multiplier** = 1.0 + 0.1 per consecutive day (caps at 2.0x)
- **Personal best bonus** = +25% when you set a new PB for a source/habit
- **Goal completion bonus** = +50 points when you hit your weekly goal
- **Note length bonus** = floor(characters / 100) x 2, capped at 20

A toast shows your points breakdown after each log.

### Streaks
Streaks are **non-punishing**. Missing a day pauses your multiplier back to 1.0x, but your streak day count never resets. You pick up where you left off.

---

## Rewards Sidebar

**Command:** `Nexus Rewards: Open rewards sidebar` (ribbon icon: trophy)

The sidebar displays:

### Level
Your current level number and academic title. Level = floor(totalPoints / 50) + 1. Titles progress through: Curious Student, Apprentice, Scholar, Theorist, Polymath, Savant, Renaissance, Luminary, Sage, Oracle, Visionary, Architect, Maestro, Philosopher, Alchemist, Grand Polymath.

A progress bar shows how close you are to the next level.

### Stats
- Total points earned
- Current streak (consecutive days)
- Total reading sessions

### Weekly Progress
Progress bars for:
- Streak toward 7 days
- Reading sessions this week (target: 5)

### Milestones
Milestones are **invisible** — you never see them before they're achieved. When you hit one, confetti fires and a banner pops up.

**Series milestones** keep escalating:
- Captures: 10, 25, 50, 100, 250, 500, 1000 notes
- Reading: 10, 25, 50, 100, 200, 500 sessions
- Points: 100, 250, 500, 1000, 2500, 5000, 10000
- Streak: 7, 14, 30, 60, 100, 365 days

**One-shot milestones** (surprise unlocks):
- Researcher — A concept with 3+ linked sources
- Confidant — First private note
- Serendipity — Used the random note button
- Inbox Zero — Cleared your entire inbox

Locked milestones show a progress bar (e.g., "12/50") so you can see you're getting closer, but the name stays hidden.

### Celebrations
- **Confetti** — Animated particles on first points, level-ups, and milestone unlocks
- **Banner** — Centered pop-up with the achievement name
- **Sound** — Optional ascending chime (C5-E5-G5). Toggle in settings.

### Close
Click the X icon in the sidebar header to dismiss the panel.

---

## Privacy

### Private Folder
The `Private/` folder is a hard exclusion zone. Notes inside it are:
- Never indexed or searched by any plugin
- Never shown in random note results
- Never read by milestone checks or progress calculations
- Never processed by Cowork automation (Phase 4)

### Blackbox Toggle
**Command:** `Nexus Core: Toggle private` (recommended hotkey: `Ctrl+Shift+P`)

Moves the currently open note into or out of `Private/`. A banner appears when viewing a private note as a visual reminder.

---

## Random Note

**Command:** `Nexus Core: Open random note` (ribbon icon: dice, recommended hotkey: `Ctrl+Shift+R`)

Opens a random note from your vault, excluding `Private/` and `Inbox/`. Useful for rediscovering old ideas and building connections.

---

## Settings

Each plugin has its own settings tab in Obsidian's Settings:

### Nexus Core
- Inbox, Concepts, Sources folder paths
- Focus mode toggle
- Draft preservation (automatic)

### Nexus Habits
- Default quality rating
- Points toast toggle

### Nexus Rewards
- Celebration sounds on/off
- Level titles on/off
- Folder paths (must match Nexus Core)
- Reset milestones (debug)
