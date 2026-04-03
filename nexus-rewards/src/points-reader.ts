import { App } from "obsidian";
import { POINTS_PATH } from "./constants";
import { readJSON } from "./utils";
import { PointsLedger, DEFAULT_LEDGER } from "./types";

function validateLedger(data: unknown): PointsLedger | null {
	if (!data || typeof data !== "object") return null;
	const obj = data as Record<string, unknown>;
	if (obj["version"] !== 1) return null;
	if (typeof obj["totalPoints"] !== "number") return null;
	if (!obj["streak"] || typeof obj["streak"] !== "object") return null;
	if (!Array.isArray(obj["entries"])) return null;
	return data as PointsLedger;
}

export async function readPointsLedger(app: App): Promise<PointsLedger | null> {
	const raw = await readJSON<unknown>(app, POINTS_PATH);
	if (!raw) return null;
	const validated = validateLedger(raw);
	if (!validated) {
		console.warn("nexus-rewards: points.json failed validation");
		return null;
	}
	return validated;
}

/** Cached ledger reader with 2-second TTL to avoid excessive disk reads. */
export class PointsCache {
	private cached: PointsLedger | null = null;
	private lastRead = 0;
	private static TTL = 2000;

	async getLedger(app: App): Promise<PointsLedger | null> {
		const now = Date.now();
		if (this.cached && now - this.lastRead < PointsCache.TTL) {
			return this.cached;
		}
		this.cached = await readPointsLedger(app);
		this.lastRead = now;
		return this.cached;
	}

	/** Force cache to re-read on next access. */
	invalidate(): void {
		this.lastRead = 0;
	}

	/** Get the last cached value without reading disk (for sync checks). */
	peek(): PointsLedger | null {
		return this.cached;
	}

	/** Return ledger or a safe default for display purposes. */
	async getLedgerOrDefault(app: App): Promise<PointsLedger> {
		const ledger = await this.getLedger(app);
		return ledger ?? structuredClone(DEFAULT_LEDGER);
	}
}
