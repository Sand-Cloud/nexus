import { App, normalizePath } from "obsidian";
import { PRIVATE_FOLDER } from "./constants";

export function isPrivatePath(path: string): boolean {
	const normalized = normalizePath(path);
	return normalized === PRIVATE_FOLDER || normalized.startsWith(PRIVATE_FOLDER + "/");
}

export async function readJSON<T>(app: App, path: string): Promise<T | null> {
	const normalized = normalizePath(path);
	const existing = app.vault.getAbstractFileByPath(normalized);
	if (!existing) return null;
	try {
		const raw = await app.vault.adapter.read(normalized);
		return JSON.parse(raw) as T;
	} catch {
		return null;
	}
}

export function todayISO(): string {
	const now = new Date();
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
