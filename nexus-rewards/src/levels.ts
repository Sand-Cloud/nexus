import { POINTS_PER_LEVEL } from "./constants";
import { LevelInfo } from "./types";

const LEVEL_TITLES: string[] = [
	"Curious Student",
	"Apprentice",
	"Scholar",
	"Theorist",
	"Polymath",
	"Savant",
	"Renaissance",
	"Luminary",
	"Sage",
	"Oracle",
	"Visionary",
	"Architect",
	"Maestro",
	"Philosopher",
	"Alchemist",
	"Grand Polymath",
];

export function computeLevel(totalPoints: number, showTitles: boolean): LevelInfo {
	const level = Math.floor(totalPoints / POINTS_PER_LEVEL) + 1;
	const pointsIntoLevel = totalPoints % POINTS_PER_LEVEL;
	const progressPercent = (pointsIntoLevel / POINTS_PER_LEVEL) * 100;

	let title: string;
	if (!showTitles) {
		title = `Level ${level}`;
	} else {
		const index = Math.min(level - 1, LEVEL_TITLES.length - 1);
		title = LEVEL_TITLES[index] ?? "Grand Polymath";
	}

	return {
		level,
		title,
		pointsIntoLevel,
		pointsNeeded: POINTS_PER_LEVEL,
		progressPercent,
	};
}

export function detectLevelUp(oldPoints: number, newPoints: number): boolean {
	const oldLevel = Math.floor(oldPoints / POINTS_PER_LEVEL) + 1;
	const newLevel = Math.floor(newPoints / POINTS_PER_LEVEL) + 1;
	return newLevel > oldLevel;
}
