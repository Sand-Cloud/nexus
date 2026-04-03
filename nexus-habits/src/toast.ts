import { Notice } from "obsidian";
import { AwardResult } from "./points-store";

export function showPointsToast(result: AwardResult): void {
	const { breakdown, wasFirstPoints, newTotal } = result;

	if (wasFirstPoints) {
		// First-ever points — warmer message (no animation, Phase 3 owns that)
		new Notice(
			`+${breakdown.total} points — you're on the board! Welcome to Nexus.`,
			5000,
		);
		return;
	}

	// Build breakdown string
	const parts: string[] = [`+${breakdown.total} points`];

	if (breakdown.streakBonus > 0) {
		const multiplier = (1 + breakdown.streakBonus / breakdown.base).toFixed(1);
		parts[0] = `+${breakdown.total} points (\u00d7${multiplier} streak)`;
	}

	// Optional "why?" detail line
	const details: string[] = [];
	details.push(`Base: ${breakdown.base}`);
	if (breakdown.streakBonus > 0) details.push(`Streak: +${breakdown.streakBonus}`);
	if (breakdown.personalBest) details.push(`PB: +${breakdown.pbBonus}`);
	if (breakdown.goalCompletion) details.push(`Goal: +${breakdown.goalBonus}`);
	if (breakdown.noteLengthBonus > 0) details.push(`Notes: +${breakdown.noteLengthBonus}`);

	const message = `${parts.join("")}\n${details.join(" \u2022 ")}`;
	new Notice(message, 4000);
}
