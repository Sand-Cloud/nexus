import {App, TFile, TFolder, normalizePath} from "obsidian";
import {PRIVATE_FOLDER, INBOX_FOLDER} from "./constants";

export function isPrivatePath(path: string): boolean {
	const normalized = normalizePath(path);
	return normalized === PRIVATE_FOLDER || normalized.startsWith(PRIVATE_FOLDER + "/");
}

export async function ensureFolderExists(app: App, folderPath: string): Promise<void> {
	const normalized = normalizePath(folderPath);
	const existing = app.vault.getAbstractFileByPath(normalized);
	if (existing instanceof TFolder) return;
	if (existing) return; // path exists but is a file — don't overwrite
	try {
		await app.vault.createFolder(normalized);
	} catch (err) {
		// Obsidian's vault index may lag behind the filesystem on plugin load.
		// If the folder already exists on disk, swallow the error.
		if (err instanceof Error && err.message.includes("Folder already exists")) return;
		throw err;
	}
}

export function getEligibleFiles(app: App, excludeInbox: boolean, inboxFolder?: string): TFile[] {
	const inbox = normalizePath(inboxFolder ?? INBOX_FOLDER);
	return app.vault.getMarkdownFiles().filter(f => {
		if (isPrivatePath(f.path)) return false;
		if (excludeInbox) {
			const normalizedPath = normalizePath(f.path);
			if (normalizedPath === inbox || normalizedPath.startsWith(inbox + "/")) return false;
		}
		return true;
	});
}

export function sanitizeFilename(name: string): string {
	// Remove characters illegal in filenames across OS
	return name.replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, " ").trim();
}

export function generateCaptureFilename(): string {
	const now = new Date();
	const pad = (n: number, len = 2) => String(n).padStart(len, "0");
	const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
	const time = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
	return `${date}-${time}.md`;
}

export async function moveFile(app: App, file: TFile, targetFolder: string): Promise<void> {
	if (isPrivatePath(targetFolder)) {
		throw new Error("Use moveToPrivate() to move files into the Private folder.");
	}
	const normalized = normalizePath(targetFolder);
	await ensureFolderExists(app, normalized);
	const newPath = normalizePath(`${normalized}/${file.name}`);
	await app.vault.rename(file, newPath);
}

export async function moveToPrivate(app: App, file: TFile): Promise<void> {
	const normalized = normalizePath(PRIVATE_FOLDER);
	await ensureFolderExists(app, normalized);
	const newPath = normalizePath(`${normalized}/${file.name}`);
	await app.vault.rename(file, newPath);
}

export function generateSlug(title: string): string {
	return title
		.toLowerCase()
		.replace(/[^a-z0-9\s-]/g, "")
		.trim()
		.split(/\s+/)
		.slice(0, 5)
		.join("-")
		.slice(0, 30);
}

// ---------------------------------------------------------------------------
// Slug-based linking utilities — used by plugins and Cowork auto-linker
// ---------------------------------------------------------------------------

/**
 * Build a slug-based wikilink: [[Full Title|slug]]
 * This format is unambiguous and doesn't depend on Obsidian alias config.
 */
export function buildSlugLink(fullTitle: string, slug: string): string {
	return `[[${fullTitle}|${slug}]]`;
}

/**
 * Insert a slug-based link into note content after a specific sentence.
 * Returns the modified content, or null if the anchor sentence wasn't found.
 *
 * The link is appended inline — e.g. "The sentence. " becomes
 * "The sentence. [[Title|slug]]"
 *
 * @param content     - Full markdown content of the note
 * @param anchorText  - The sentence after which to insert the link
 * @param fullTitle   - The full title of the target note
 * @param slug        - The slug of the target note
 */
export function insertSlugLink(
	content: string,
	anchorText: string,
	fullTitle: string,
	slug: string,
): string | null {
	const idx = content.indexOf(anchorText);
	if (idx === -1) return null;

	const link = buildSlugLink(fullTitle, slug);
	const insertPos = idx + anchorText.length;

	// Avoid double-inserting
	const after = content.slice(insertPos, insertPos + link.length + 5);
	if (after.includes(`|${slug}]]`)) return null;

	// Insert link after the anchor, with a space
	const before = content.slice(0, insertPos);
	const rest = content.slice(insertPos);
	const spacer = before.endsWith(" ") || rest.startsWith(" ") ? "" : " ";
	return before + spacer + link + rest;
}

/**
 * Extract the slug from a note's raw markdown frontmatter.
 * Works with raw file content (no Obsidian API needed).
 */
export function extractSlugFromFrontmatter(content: string): string | null {
	const match = content.match(/^---\n[\s\S]*?\nslug:\s*"?([^"\n]+)"?\n[\s\S]*?---/);
	return match?.[1]?.trim() ?? null;
}

/**
 * Check if a note's content already contains a link to a given slug.
 */
export function hasLinkToSlug(content: string, slug: string): boolean {
	return content.includes(`|${slug}]]`) || content.includes(`[[${slug}]]`);
}
