// --- Read-only copies from nexus-habits (each plugin compiles separately) ---

export interface PointsBreakdown {
	base: number;
	streakBonus: number;
	personalBest: boolean;
	pbBonus: number;
	goalCompletion: boolean;
	goalBonus: number;
	noteLengthBonus: number;
	total: number;
}

export interface StreakData {
	currentDays: number;
	multiplier: number;
	lastActiveDate: string | null;
	pausedSince: string | null;
}

export interface PointsEntry {
	date: string;
	habit: string;
	points: number;
	breakdown: PointsBreakdown;
}

export interface PointsLedger {
	version: number;
	totalPoints: number;
	streak: StreakData;
	entries: PointsEntry[];
	personalBests: Record<string, { duration: number; date: string }>;
	isFirstPoints: boolean;
}

export const DEFAULT_LEDGER: PointsLedger = {
	version: 1,
	totalPoints: 0,
	streak: {
		currentDays: 0,
		multiplier: 1.0,
		lastActiveDate: null,
		pausedSince: null,
	},
	entries: [],
	personalBests: {},
	isFirstPoints: true,
};

// --- nexus-rewards types ---

export interface NexusRewardsSettings {
	firedMilestones: Record<string, boolean>;
	soundEnabled: boolean;
	showLevelTitles: boolean;
	lastKnownPoints: number;
	lastKnownLevel: number;
	inboxFolder: string;
	conceptsFolder: string;
	sourcesFolder: string;
}

export const DEFAULT_SETTINGS: NexusRewardsSettings = {
	firedMilestones: {},
	soundEnabled: false,
	showLevelTitles: true,
	lastKnownPoints: 0,
	lastKnownLevel: 1,
	inboxFolder: "Inbox",
	conceptsFolder: "Concepts",
	sourcesFolder: "Sources",
};

export interface LevelInfo {
	level: number;
	title: string;
	pointsIntoLevel: number;
	pointsNeeded: number;
	progressPercent: number;
}

export type CelebrationType = "first-points" | "level-up" | "milestone" | "goal-completion";

export interface MilestoneDefinition {
	id: string;
	title: string;
	description: string;
	emoji: string;
	/** Whether to show progress hints in sidebar (e.g. "12/50") */
	showProgress: boolean;
}

export interface ProgressBarData {
	label: string;
	current: number;
	max: number;
	percent: number;
	unit: string;
}
