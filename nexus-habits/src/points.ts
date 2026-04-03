import { PointsBreakdown, PointsLedger } from "./types";
import { todayISO } from "./utils";

export function updateStreak(ledger: PointsLedger, today: string): void {
	const last = ledger.streak.lastActiveDate;

	if (last === today) {
		// Already logged today — no streak change
		return;
	}

	if (last) {
		const lastDate = new Date(last + "T00:00:00");
		const todayDate = new Date(today + "T00:00:00");
		const diffDays = Math.round((todayDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));

		if (diffDays === 1) {
			// Consecutive day — increment streak
			ledger.streak.currentDays++;
			ledger.streak.multiplier = Math.min(1.0 + ledger.streak.currentDays * 0.1, 2.0);
			ledger.streak.pausedSince = null;
		} else if (diffDays > 1) {
			// Missed days — pause multiplier but freeze currentDays
			ledger.streak.multiplier = 1.0;
			ledger.streak.pausedSince = last;
			// currentDays stays frozen — resumes incrementing on return
		}
	} else {
		// First ever log
		ledger.streak.currentDays = 1;
		ledger.streak.multiplier = 1.0;
	}

	ledger.streak.lastActiveDate = today;
}

export function calculatePoints(
	durationMinutes: number,
	quality: number,
	habitId: string,
	notesCharCount: number,
	ledger: PointsLedger,
	goalJustCompleted: boolean,
): PointsBreakdown {
	// Base points: duration * quality, minimum 5
	const rawBase = durationMinutes * quality;
	const base = Math.max(rawBase, 5);

	// Streak bonus
	const afterStreak = Math.round(base * ledger.streak.multiplier);
	const streakBonus = afterStreak - base;

	// Personal best detection
	const prevBest = ledger.personalBests[habitId];
	const isPersonalBest = durationMinutes > 0 && (!prevBest || durationMinutes > prevBest.duration);
	const pbBonus = isPersonalBest ? Math.round(base * 0.25) : 0;

	// Goal completion bonus
	const goalBonus = goalJustCompleted ? 50 : 0;

	// Note length bonus: 2 pts per 100 chars, capped at 20
	const noteLengthBonus = Math.min(Math.floor(notesCharCount / 100) * 2, 20);

	const total = base + streakBonus + pbBonus + goalBonus + noteLengthBonus;

	return {
		base,
		streakBonus,
		personalBest: isPersonalBest,
		pbBonus,
		goalCompletion: goalJustCompleted,
		goalBonus,
		noteLengthBonus,
		total,
	};
}

export function applyPoints(
	ledger: PointsLedger,
	habitId: string,
	durationMinutes: number,
	breakdown: PointsBreakdown,
): void {
	const today = todayISO();

	// Update personal best if applicable
	if (breakdown.personalBest && durationMinutes > 0) {
		ledger.personalBests[habitId] = { duration: durationMinutes, date: today };
	}

	// Add entry
	ledger.entries.push({
		date: new Date().toISOString(),
		habit: habitId,
		points: breakdown.total,
		breakdown,
	});

	// Update total
	ledger.totalPoints += breakdown.total;

	// First points flag
	if (ledger.isFirstPoints) {
		ledger.isFirstPoints = false;
	}
}
