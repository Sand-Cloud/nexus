import { App, normalizePath, TFile } from "obsidian";
import { HABITS_FOLDER } from "./constants";
import { ensureFolderExists, todayISO } from "./utils";
import { HabitLogData } from "./types";

function buildFrontmatter(data: HabitLogData): string {
	const lines = [
		"---",
		"type: habit-log",
		`habit: ${data.habitId}`,
		`date: ${data.date}`,
	];
	if (data.durationMinutes > 0) {
		lines.push(`duration_minutes: ${data.durationMinutes}`);
	}
	lines.push(
		`value: ${data.value}`,
		`quality: ${data.quality}`,
		`notes_length: ${data.notesLength}`,
		`points_earned: ${data.pointsEarned}`,
		"---",
	);
	return lines.join("\n");
}

async function nextAvailablePath(app: App, folder: string, date: string): Promise<string> {
	const basePath = normalizePath(`${folder}/${date}.md`);
	if (!app.vault.getAbstractFileByPath(basePath)) return basePath;

	let suffix = 2;
	// eslint-disable-next-line no-constant-condition
	while (true) {
		const candidate = normalizePath(`${folder}/${date}-${suffix}.md`);
		if (!app.vault.getAbstractFileByPath(candidate)) return candidate;
		suffix++;
	}
}

export async function writeHabitLog(app: App, data: HabitLogData): Promise<TFile> {
	const folder = normalizePath(`${HABITS_FOLDER}/${data.habitId}`);
	await ensureFolderExists(app, folder);
	const filePath = await nextAvailablePath(app, folder, data.date);
	const frontmatter = buildFrontmatter(data);
	const body = data.notes.trim() ? `\n${data.notes.trim()}\n` : "\n";
	return await app.vault.create(filePath, frontmatter + body);
}

export function getHabitLogFiles(app: App, habitId: string): TFile[] {
	const folder = normalizePath(`${HABITS_FOLDER}/${habitId}`);
	return app.vault.getMarkdownFiles().filter(f => {
		return normalizePath(f.path).startsWith(folder + "/");
	});
}

export async function getLastLogDate(app: App, habitId: string): Promise<string | null> {
	const files = getHabitLogFiles(app, habitId);
	if (files.length === 0) return null;

	// Files are named YYYY-MM-DD.md — sort descending by name
	const sorted = files.sort((a, b) => b.basename.localeCompare(a.basename));
	const latest = sorted[0];
	if (!latest) return null;

	// Extract date from filename (YYYY-MM-DD or YYYY-MM-DD-2)
	const match = /^(\d{4}-\d{2}-\d{2})/.exec(latest.basename);
	return match ? match[1]! : null;
}

export function daysSince(dateStr: string): number {
	const then = new Date(dateStr + "T00:00:00");
	const now = new Date(todayISO() + "T00:00:00");
	const diff = now.getTime() - then.getTime();
	return Math.floor(diff / (1000 * 60 * 60 * 24));
}
