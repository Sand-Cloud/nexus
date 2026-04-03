# Audit 05 — Mobile
**Auditor Role:** Mobile UX Engineer / Accessibility Analyst  
**Subject:** the user (personal build)  
**Scope:** Which Nexus features work on Obsidian mobile, which degrade gracefully, which break entirely, and what the mobile-specific interaction patterns should be.

> All `[MOB NOTE]` blocks are additive suggestions. The original spec is untouched. Claude Code treats each note as an optional implementation detail or acceptance criterion.

---

## The Core Question This Audit Answers

The spec says capture "works identically on Obsidian mobile." This audit tests that claim across the full feature surface and identifies where "works identically" is impossible, where it requires platform-specific code, and where mobile is actually a *better* context than desktop for certain features.

---

## Obsidian Mobile: What Engineers Need to Know

Key platform constraints before auditing features:

1. **No filesystem access outside the vault.** Mobile plugins cannot run shell commands, spawn processes, or access system paths. All plugin code runs inside Obsidian's sandbox.
2. **No global hotkeys on mobile.** iOS and Android do not support global hotkeys that work from other apps. Any hotkey-based feature must have a tap-based alternative.
3. **Obsidian mobile uses the same plugin API.** Plugins that run on desktop run on mobile with the same code, but UI components behave differently (sidebar panels, floating modals, touch events).
4. **No Cowork on mobile.** Cowork runs on the Claude desktop app and has no mobile equivalent. All Cowork features are desktop-only by definition.
5. **Performance constraints are real.** Mobile devices, especially older iPhones or mid-range Android devices, will struggle with features that process large numbers of files.

---

## Feature-by-Feature Mobile Audit

### Nexus Core

#### Capture Modal

**Desktop behavior:** Global hotkey opens floating modal from anywhere in Obsidian.

**Mobile behavior:** No global hotkey available. The hotkey must be replaced with a dedicated tap target.

> **[MOB NOTE 1]**  
> Add a **persistent floating action button (FAB)** on mobile — a circular button pinned to the bottom-right of the screen, visible at all times within Obsidian. Single tap opens the capture modal. This is the standard mobile pattern for "primary quick action" and is well-established in mobile UX.

> **[MOB NOTE 2]**  
> The capture modal on mobile must be tested with the **software keyboard open.** On iOS, the keyboard pushes the modal up, which can hide the text field or the submit button. The modal must be designed to reflow correctly when the keyboard is present. Test explicitly on iOS 16+ and Android 13+.

> **[MOB NOTE 3]**  
> On mobile, after typing a capture, the user submits with the **keyboard's "Done" or "Return" key**, not by clicking a button. The plugin must listen for `keydown` Enter on mobile to submit. Additionally, add a visible "Capture" button below the text field as a tap alternative — mobile users do not expect keyboard shortcuts.

> **[MOB NOTE 4]**  
> Draft preservation (recommended in the psych audit) is especially critical on mobile, where the user might switch apps mid-capture. The draft should persist across app switches using `localStorage` or Obsidian's own data store, not just in-memory.

---

#### Inbox View

**Desktop behavior:** Sidebar panel with full note previews and three action buttons per note.

**Mobile behavior:** Obsidian mobile uses a bottom sheet / drawer for sidebar panels. The three-button action row per note will likely be too small for comfortable touch targets on mobile.

> **[MOB NOTE 5]**  
> On mobile, the Inbox item actions (Promote, Link, Discard) should be accessible via **swipe gestures**:  
> - Swipe right → Promote  
> - Swipe left → Discard  
> - Long press → Link  
>  
> The three buttons should still be visible as a secondary tap option, but the swipe interface dramatically improves mobile speed. This is the pattern used by email and to-do apps (Spark, Todoist, Things) for exactly this use case.

> **[MOB NOTE 6]**  
> Minimum touch target size for all action buttons: **44×44 points** (Apple HIG standard, also recommended by Google Material Design). Audit every interactive element in the Inbox view for this constraint.

---

#### Random Note Button

**Desktop behavior:** Persistent button in the left sidebar.

**Mobile behavior:** Left sidebar is collapsed by default on mobile.

> **[MOB NOTE 7]**  
> On mobile, surface the Random Note button in **two locations**: (1) inside the sidebar when open, and (2) as a secondary action in the FAB menu (a small icon next to the main capture FAB). This ensures the user can access it without navigating the sidebar.

---

### Nexus Habits

#### Reading Log

**Desktop behavior:** Opens a modal or side panel with the full log form.

**Mobile behavior:** This is the feature most likely to be used on mobile — the user is reading a physical book or e-reader and wants to log the session without going to his laptop.

> **[MOB NOTE 8]**  
> The reading log on mobile should have a **dedicated mobile-optimized layout**:  
> - Full-screen modal (not a small pop-up)  
> - Large touch targets for all inputs  
> - Star rating via tap (5 tappable stars, pre-selected at 3)  
> - "Continue last source" as the primary button at the top — most reading sessions are continuations  
> - Duration via start/stop timer (already recommended in psych audit) is the only acceptable mobile input for time — no text field

> **[MOB NOTE 9]**  
> Test the reading log with **one-handed operation.** the user might be holding a book in one hand and logging with the other. All primary actions should be reachable in the bottom two-thirds of the screen (within thumb reach). The submit/save button must be at the bottom, not the top.

#### Custom Habits — Quick Log

> **[MOB NOTE 10]**  
> The **quick log** feature (recommended in the psych audit) is especially important on mobile. A quick log on desktop is a convenience. A quick log on mobile is the difference between logging and not logging. The quick log should be accessible directly from the FAB menu — not buried inside the habits tab.

---

### Nexus Rewards

#### Progress Bars and Dashboard

**Desktop behavior:** Dedicated sidebar view or panel.

**Mobile behavior:** Obsidian mobile panels are accessible but not always visible. The dashboard may require navigation to find.

> **[MOB NOTE 11]**  
> On mobile, the **level and points display** should be visible in the bottom bar or a persistent header position — somewhere the user sees it without navigating to the dashboard. A single line: *"Scholar · 847 pts"* is sufficient. The full dashboard remains accessible on tap.

#### Celebratory Animations

**Desktop behavior:** Confetti, full-screen animation.

**Mobile behavior:** CSS animations and canvas-based effects (confetti) are supported on mobile but performance varies.

> **[MOB NOTE 12]**  
> Cap all celebratory animations at **60 frames/second with a 2-second maximum duration** and test explicitly on a mid-range device (e.g. iPhone SE, Samsung Galaxy A-series). A laggy celebration is worse than no celebration. Add a **performance detection fallback**: if the device's animation frame rate drops below 30fps during the animation, switch to a simpler single-flash effect rather than continuing a stuttering confetti sequence.

---

### Cowork Layer

> **[MOB NOTE 13]**  
> **Cowork has no mobile component and this must be clearly documented.** The `_nexus/` data files generated by Cowork (autolink-log, challenge injections, weekly digest) will appear in the vault on mobile via sync, and are fully readable on mobile. But the cron jobs themselves only run when the Claude desktop app is open on the desktop machine.  
>  
> In the mobile plugin UI, any references to Cowork features should include a small note: *"Generated by Cowork on desktop."* the user should never wonder why challenges aren't appearing on mobile when he hasn't opened his laptop.

---

## Mobile-Specific Features Worth Adding

The mobile context creates two genuine opportunities not in the spec:

> **[MOB NOTE 14 — Ambient Reading Timer]**  
> A persistent notification (or lock screen widget on iOS 16+ with Live Activities) showing *"Reading: The Road to Serfdom · 00:23:45"* while a reading session is active. the user can set his phone face-down and have the timer running without keeping Obsidian open. When he finishes, the notification takes him back to the log form with the duration pre-filled. This is only possible on mobile.

> **[MOB NOTE 15 — Share Sheet Integration]**  
> On iOS and Android, apps can share text to other apps via the share sheet. Implement a **Nexus capture target in the share sheet** — when the user highlights text in Safari, a PDF reader, or Kindle and taps Share, Nexus appears as an option. Tapping it opens the capture modal with the shared text pre-filled. This is the frictionless mobile capture for reading highlights.  
>  
> *Note: iOS Share Sheet extensions require a separate app extension target. Android Intent filters can be handled within the Obsidian plugin on Android. This may be out of scope for v1 but is worth noting for a roadmap.*

---

## Mobile Testing Checklist

Before any release, the following must be manually tested on both iOS and Android:

| Test | iOS | Android |
|------|-----|---------|
| Capture modal opens with one tap | ✓ | ✓ |
| Software keyboard does not obscure modal | ✓ | ✓ |
| Draft persists across app switch | ✓ | ✓ |
| Inbox swipe gestures work | ✓ | ✓ |
| All touch targets ≥ 44×44pt | ✓ | ✓ |
| Reading log one-handed reachable | ✓ | ✓ |
| Quick log accessible from FAB | ✓ | ✓ |
| Celebratory animation runs at 60fps | ✓ | ✓ |
| Level/points visible without navigation | ✓ | ✓ |
| No Cowork features shown as active on mobile | ✓ | ✓ |
