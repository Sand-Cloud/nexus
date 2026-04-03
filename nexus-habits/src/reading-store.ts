import { App, normalizePath, TFile } from "obsidian";
import { READING_FOLDER } from "./constants";
import { ensureFolderExists, todayISO } from "./utils";
import { ReadingSessionData } from "./types";

function buildFrontmatter(data: ReadingSessionData): string {
	return [
		"---",
		"type: reading-session",
		`source: "${data.source}"`,
		`date: ${data.date}`,
		`duration_minutes: ${data.durationMinutes}`,
		`pages: "${data.pages}"`,
		`quality: ${data.quality}`,
		`takeaway: "${data.takeaway.replace(/"/g, '\\"')}"`,
		`notes_length: ${data.notesLength}`,
		`points_earned: ${data.pointsEarned}`,
		"---",
	].join("\n");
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

export async function writeReadingSession(app: App, data: ReadingSessionData): Promise<TFile> {
	await ensureFolderExists(app, READING_FOLDER);
	const filePath = await nextAvailablePath(app, READING_FOLDER, data.date);
	const frontmatter = buildFrontmatter(data);
	const body = data.extendedNotes.trim() ? `\n${data.extendedNotes.trim()}\n` : "\n";
	const content = frontmatter + body;
	return await app.vault.create(filePath, content);
}

export function getReadingSessionFiles(app: App): TFile[] {
	const folder = normalizePath(READING_FOLDER);
	return app.vault.getMarkdownFiles().filter(f => {
		const normalized = normalizePath(f.path);
		return normalized.startsWith(folder + "/");
	});
}

export async function getSessionCountForSource(app: App, sourceWikilink: string): Promise<number> {
	const files = getReadingSessionFiles(app);
	let count = 0;
	for (const file of files) {
		const content = await app.vault.cachedRead(file);
		if (content.includes(`source: "${sourceWikilink}"`)) {
			count++;
		}
	}
	return count;
}

export async function getTotalDurationForSource(app: App, sourceWikilink: string): Promise<number> {
	const files = getReadingSessionFiles(app);
	let total = 0;
	for (const file of files) {
		const content = await app.vault.cachedRead(file);
		if (content.includes(`source: "${sourceWikilink}"`)) {
			const match = /duration_minutes:\s*(\d+)/.exec(content);
			if (match) total += parseInt(match[1]!, 10);
		}
	}
	return total;
}
