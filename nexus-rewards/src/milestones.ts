import { App, normalizePath } from "obsidian";
import { READING_FOLDER, PRIVATE_FOLDER } from "./constants";
import { PointsLedger, MilestoneDefinition, NexusRewardsSettings } from "./types";
import { isPrivatePath } from "./utils";
import { countTotalReadingSessions } from "./progress";

// ---------------------------------------------------------------------------
// Scalable milestone system — milestones keep coming forever.
//
// Each "series" defines escalating thresholds. When the user hits one, the
// next in that series becomes the new target. The milestone ID encodes the
// series + threshold so each fires exactly once: e.g. "captures-10",
// "captures-25", "captures-50", "captures-100", ...
// ---------------------------------------------------------------------------

interface MilestoneSeries {
	/** Unique series key, used as prefix for milestone IDs */
	key: string;
	/** Escalating thresholds */
	thresholds: number[];
	/** Returns the current value to compare against thresholds */
	measure: (app: App, ledger: PointsLedger, settings: NexusRewardsSettings) => number | Promise<number>;
	/** Generate display info for a given threshold */
	display: (threshold: number) => { title: string; description: string; emoji: string };
}

// --- One-shot milestones (fire once, no series) ---

interface OneshotMilestone {
	id: string;
	check: (app: App, ledger: PointsLedger, settings: NexusRewardsSettings) => boolean | Promise<boolean>;
	display: { title: string; description: string; emoji: string };
}

// ========================= SERIES DEFINITIONS =========================

function countVaultNotes(app: App, settings: NexusRewardsSettings): number {
	const folders = [
		normalizePath(settings.inboxFolder),
		normalizePath(settings.conceptsFolder),
		normalizePath(settings.sourcesFolder),
	];
	return app.vault.getMarkdownFiles().filter(f => {
		if (isPrivatePath(f.path)) return false;
		return folders.some(folder => f.path === folder || f.path.startsWith(folder + "/"));
	}).length;
}

const SERIES: MilestoneSeries[] = [
	{
		key: "captures",
		thresholds: [10, 25, 50, 100, 250, 500, 1000],
		measure: (app, _ledger, settings) => countVaultNotes(app, settings),
		display: (t) => ({
			title: t === 10 ? "Thought Collector" : `${t} Notes`,
			description: `Captured ${t} notes across your vault`,
			emoji: "📝",
		}),
	},
	{
		key: "reading",
		thresholds: [10, 25, 50, 100, 200, 500],
		measure: (app) => countTotalReadingSessions(app),
		display: (t) => ({
			title: t === 50 ? "Voracious Reader" : `${t} Sessions`,
			description: `Completed ${t} reading sessions`,
			emoji: "📚",
		}),
	},
	{
		key: "points",
		thresholds: [100, 250, 500, 1000, 2500, 5000, 10000],
		measure: (_app, ledger) => ledger.totalPoints,
		display: (t) => ({
			title: t === 100 ? "Century" : `${t} Points`,
			description: `Earned ${t} total points`,
			emoji: "⭐",
		}),
	},
	{
		key: "streak",
		thresholds: [7, 14, 30, 60, 100, 365],
		measure: (_app, ledger) => ledger.streak.currentDays,
		display: (t) => ({
			title: t === 7 ? "Consistency" : `${t}-Day Streak`,
			description: `Maintained a ${t}-day streak`,
			emoji: "🔥",
		}),
	},
];

// ========================= ONE-SHOT DEFINITIONS =========================

function countSourceLinksInConcept(content: string): number {
	const matches = content.match(/\[\[Sources\//g);
	return matches ? matches.length : 0;
}

const ONESHOTS: OneshotMilestone[] = [
	{
		id: "concept-3-sources",
		check: async (app, _ledger, settings) => {
			const conceptsPath = normalizePath(settings.conceptsFolder);
			const conceptFiles = app.vault.getMarkdownFiles().filter(
				f => f.path.startsWith(conceptsPath + "/"),
			);
			for (const file of conceptFiles) {
				const content = await app.vault.cachedRead(file);
				if (countSourceLinksInConcept(content) >= 3) return true;
			}
			return false;
		},
		display: {
			title: "Researcher",
			description: "A concept with 3 linked sources",
			emoji: "🔬",
		},
	},
	{
		id: "first-private-note",
		check: (app) => {
			return app.vault.getMarkdownFiles().some(f => isPrivatePath(f.path));
		},
		display: {
			title: "Confidant",
			description: "Created your first private note",
			emoji: "🔒",
		},
	},
	{
		id: "first-random-note",
		check: (app) => {
			const marker = app.vault.getAbstractFileByPath(normalizePath("_nexus/random-note-used.json"));
			return marker !== null;
		},
		display: {
			title: "Serendipity",
			description: "Pressed the random note button",
			emoji: "🎲",
		},
	},
	{
		id: "inbox-zero",
		check: (app, ledger, settings) => {
			if (!ledger || ledger.entries.length === 0) return false;
			const inboxPath = normalizePath(settings.inboxFolder);
			const inboxFiles = app.vault.getMarkdownFiles().filter(
				f => {
					const dir = f.parent?.path ?? "";
					return normalizePath(dir) === inboxPath;
				},
			);
			return inboxFiles.length === 0;
		},
		display: {
			title: "Inbox Zero",
			description: "Cleared your entire inbox",
			emoji: "✨",
		},
	},
	{
		id: "first-cowork-challenge",
		// Phase 4 — always false until Cowork writes a marker
		check: (app) => {
			const marker = app.vault.getAbstractFileByPath(normalizePath("_nexus/cowork-challenge.json"));
			return marker !== null;
		},
		display: {
			title: "Questioned",
			description: "Had a note challenged by Cowork",
			emoji: "❓",
		},
	},
];

// ========================= CHECK ENGINE =========================

export interface AchievedMilestone {
	id: string;
	title: string;
	description: string;
	emoji: string;
}

/**
 * Check all milestones and return newly achieved ones.
 * Skips milestones already in settings.firedMilestones.
 */
export async function checkMilestones(
	app: App,
	ledger: PointsLedger,
	settings: NexusRewardsSettings,
): Promise<AchievedMilestone[]> {
	const achieved: AchievedMilestone[] = [];

	// Check series milestones
	for (const series of SERIES) {
		const value = await series.measure(app, ledger, settings);
		for (const threshold of series.thresholds) {
			const id = `${series.key}-${threshold}`;
			if (settings.firedMilestones[id]) continue;
			if (value >= threshold) {
				const info = series.display(threshold);
				achieved.push({ id, ...info });
			} else {
				// Thresholds are ordered — stop at first unmet
				break;
			}
		}
	}

	// Check one-shot milestones
	for (const oneshot of ONESHOTS) {
		if (settings.firedMilestones[oneshot.id]) continue;
		const hit = await oneshot.check(app, ledger, settings);
		if (hit) {
			achieved.push({ id: oneshot.id, ...oneshot.display });
		}
	}

	return achieved;
}

/**
 * Get all milestone definitions for sidebar display.
 * Returns achieved milestones and the next target in each series.
 */
export async function getMilestoneDisplay(
	ledger: PointsLedger,
	settings: NexusRewardsSettings,
	app: App,
): Promise<{ achieved: AchievedMilestone[]; upcoming: { id: string; emoji: string; showProgress: boolean; current?: number; target?: number }[] }> {
	const achieved: AchievedMilestone[] = [];
	const upcoming: { id: string; emoji: string; showProgress: boolean; current?: number; target?: number }[] = [];

	// Collect achieved + next target from each series
	for (const series of SERIES) {
		let foundNext = false;
		for (const threshold of series.thresholds) {
			const id = `${series.key}-${threshold}`;
			if (settings.firedMilestones[id]) {
				const info = series.display(threshold);
				achieved.push({ id, ...info });
			} else if (!foundNext) {
				// Next target in this series — show progress hint
				const current = await series.measure(app, ledger, settings);
				upcoming.push({
					id,
					emoji: series.display(threshold).emoji,
					showProgress: true,
					current,
					target: threshold,
				});
				foundNext = true;
			}
		}
	}

	// One-shots: achieved or hidden
	for (const oneshot of ONESHOTS) {
		if (settings.firedMilestones[oneshot.id]) {
			achieved.push({ id: oneshot.id, ...oneshot.display });
		} else {
			upcoming.push({
				id: oneshot.id,
				emoji: "❓",
				showProgress: false,
			});
		}
	}

	return { achieved, upcoming };
}
