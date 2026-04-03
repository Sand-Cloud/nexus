import { App, normalizePath } from "obsidian";
import { READING_FOLDER, POINTS_PER_LEVEL } from "./constants";
import { PointsLedger, LevelInfo, ProgressBarData } from "./types";

/** Get the Monday of the current ISO week as YYYY-MM-DD. */
function weekStartISO(): string {
	const now = new Date();
	const day = now.getDay();
	const diff = day === 0 ? -6 : 1 - day; // Monday = 1
	const monday = new Date(now);
	monday.setDate(now.getDate() + diff);
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${monday.getFullYear()}-${pad(monday.getMonth() + 1)}-${pad(monday.getDate())}`;
}

/** Count reading session files from the current week. */
function countReadingSessionsThisWeek(app: App): number {
	const start = weekStartISO();
	const readingPath = normalizePath(READING_FOLDER);
	return app.vault.getMarkdownFiles().filter(f => {
		if (!f.path.startsWith(readingPath + "/")) return false;
		// Filenames are YYYY-MM-DD.md (possibly with -2 suffix)
		const datePart = f.basename.slice(0, 10);
		return datePart >= start;
	}).length;
}

/** Count total reading session files. */
export function countTotalReadingSessions(app: App): number {
	const readingPath = normalizePath(READING_FOLDER);
	return app.vault.getMarkdownFiles().filter(f =>
		f.path.startsWith(readingPath + "/"),
	).length;
}

export function calculateProgressBars(
	ledger: PointsLedger,
	levelInfo: LevelInfo,
	app: App,
): ProgressBarData[] {
	const bars: ProgressBarData[] = [];

	// Level progress
	bars.push({
		label: "Level Progress",
		current: levelInfo.pointsIntoLevel,
		max: POINTS_PER_LEVEL,
		percent: levelInfo.progressPercent,
		unit: "pts",
	});

	// Streak progress toward 7 days
	const streakDays = ledger.streak.currentDays;
	bars.push({
		label: "Streak",
		current: Math.min(streakDays, 7),
		max: 7,
		percent: Math.min((streakDays / 7) * 100, 100),
		unit: "days",
	});

	// Reading sessions this week
	const sessionsThisWeek = countReadingSessionsThisWeek(app);
	bars.push({
		label: "Reading This Week",
		current: Math.min(sessionsThisWeek, 5),
		max: 5,
		percent: Math.min((sessionsThisWeek / 5) * 100, 100),
		unit: "sessions",
	});

	return bars;
}
