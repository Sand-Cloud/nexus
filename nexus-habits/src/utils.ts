import { App, TFolder, normalizePath } from "obsidian";
import { PRIVATE_FOLDER } from "./constants";

export function isPrivatePath(path: string): boolean {
	const normalized = normalizePath(path);
	return normalized === PRIVATE_FOLDER || normalized.startsWith(PRIVATE_FOLDER + "/");
}

export async function ensureFolderExists(app: App, folderPath: string): Promise<void> {
	const normalized = normalizePath(folderPath);
	const existing = app.vault.getAbstractFileByPath(normalized);
	if (existing instanceof TFolder) return;
	if (existing) return;
	try {
		await app.vault.createFolder(normalized);
	} catch (err) {
		if (err instanceof Error && err.message.includes("Folder already exists")) return;
		throw err;
	}
}

export function todayISO(): string {
	const now = new Date();
	const pad = (n: number) => String(n).padStart(2, "0");
	return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function nowISO(): string {
	return new Date().toISOString();
}

export async function atomicWriteJSON(app: App, path: string, data: unknown): Promise<void> {
	const content = JSON.stringify(data, null, 2);
	const normalized = normalizePath(path);
	const existing = app.vault.getAbstractFileByPath(normalized);
	if (existing) {
		await app.vault.adapter.write(normalized, content);
	} else {
		await app.vault.create(normalized, content);
	}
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
