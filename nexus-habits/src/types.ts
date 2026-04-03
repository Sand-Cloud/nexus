export interface HabitDefinition {
	id: string;
	name: string;
	trackingType: "session" | "goal" | "both";
	unit: string;
	goal?: {
		target: number;
		cadence: "daily" | "weekly" | "monthly" | "total";
	};
	docTemplate?: string;
	createdAt: string;
}

export interface NexusHabitsSettings {
	habits: HabitDefinition[];
	lastReadingSource: string;
	defaultQuality: number;
	showPointsToast: boolean;
}

export const DEFAULT_SETTINGS: NexusHabitsSettings = {
	habits: [],
	lastReadingSource: "",
	defaultQuality: 3,
	showPointsToast: true,
};

export interface ReadingSessionData {
	source: string;
	date: string;
	durationMinutes: number;
	pages: string;
	quality: number;
	takeaway: string;
	extendedNotes: string;
	notesLength: number;
	pointsEarned: number;
}

export interface HabitLogData {
	habitId: string;
	habitName: string;
	date: string;
	durationMinutes: number;
	value: number;
	quality: number;
	notes: string;
	docLink: string;
	notesLength: number;
	pointsEarned: number;
}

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

export interface PointsLedger {
	version: number;
	totalPoints: number;
	streak: StreakData;
	entries: PointsEntry[];
	personalBests: Record<string, { duration: number; date: string }>;
	isFirstPoints: boolean;
}

export interface PointsEntry {
	date: string;
	habit: string;
	points: number;
	breakdown: PointsBreakdown;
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
