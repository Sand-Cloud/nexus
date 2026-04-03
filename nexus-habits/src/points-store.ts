import { App } from "obsidian";
import { POINTS_PATH, NEXUS_FOLDER } from "./constants";
import { ensureFolderExists, atomicWriteJSON, readJSON } from "./utils";
import { PointsLedger, PointsBreakdown, DEFAULT_LEDGER } from "./types";
import { updateStreak, calculatePoints, applyPoints } from "./points";
import { todayISO } from "./utils";

// In-memory mutex to prevent concurrent writes
let writePromise: Promise<void> = Promise.resolve();

function validateLedger(data: unknown): PointsLedger | null {
	if (!data || typeof data !== "object") return null;
	const obj = data as Record<string, unknown>;
	if (obj["version"] !== 1) return null;
	if (typeof obj["totalPoints"] !== "number") return null;
	if (!obj["streak"] || typeof obj["streak"] !== "object") return null;
	if (!Array.isArray(obj["entries"])) return null;
	return data as PointsLedger;
}

export async function readLedger(app: App): Promise<PointsLedger> {
	const raw = await readJSON<unknown>(app, POINTS_PATH);
	if (!raw) return structuredClone(DEFAULT_LEDGER);
	const validated = validateLedger(raw);
	if (!validated) {
		console.warn("nexus-habits: points.json failed validation, using default ledger");
		return structuredClone(DEFAULT_LEDGER);
	}
	return validated;
}

async function writeLedger(app: App, ledger: PointsLedger): Promise<void> {
	await ensureFolderExists(app, NEXUS_FOLDER);
	await atomicWriteJSON(app, POINTS_PATH, ledger);
}

export interface AwardResult {
	breakdown: PointsBreakdown;
	wasFirstPoints: boolean;
	newTotal: number;
}

export async function awardPoints(
	app: App,
	habitId: string,
	durationMinutes: number,
	quality: number,
	notesCharCount: number,
	goalJustCompleted: boolean,
): Promise<AwardResult> {
	// Serialize writes through promise chain
	const result = await new Promise<AwardResult>((resolve, reject) => {
		writePromise = writePromise.then(async () => {
			try {
				const ledger = await readLedger(app);
				const wasFirst = ledger.isFirstPoints;
				const today = todayISO();

				// Update streak before calculating points
				updateStreak(ledger, today);

				const breakdown = calculatePoints(
					durationMinutes,
					quality,
					habitId,
					notesCharCount,
					ledger,
					goalJustCompleted,
				);

				applyPoints(ledger, habitId, durationMinutes, breakdown);
				await writeLedger(app, ledger);

				resolve({
					breakdown,
					wasFirstPoints: wasFirst,
					newTotal: ledger.totalPoints,
				});
			} catch (err) {
				reject(err);
			}
		});
	});

	return result;
}
