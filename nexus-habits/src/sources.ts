import { App, FuzzySuggestModal, TFile, normalizePath } from "obsidian";
import { SOURCES_FOLDER } from "./constants";
import { isPrivatePath } from "./utils";

export function getSourceFiles(app: App): TFile[] {
	const sourcesPath = normalizePath(SOURCES_FOLDER);
	return app.vault.getMarkdownFiles().filter(f => {
		if (isPrivatePath(f.path)) return false;
		const normalized = normalizePath(f.path);
		return normalized === sourcesPath || normalized.startsWith(sourcesPath + "/");
	});
}

export function sourceDisplayName(file: TFile): string {
	return file.basename;
}

export function sourceWikilink(file: TFile): string {
	return `[[${file.path.replace(/\.md$/, "")}]]`;
}

export class SourceSuggestModal extends FuzzySuggestModal<TFile> {
	private onChoose: (file: TFile) => void;

	constructor(app: App, onChoose: (file: TFile) => void) {
		super(app);
		this.onChoose = onChoose;
		this.setPlaceholder("Search sources...");
	}

	getItems(): TFile[] {
		return getSourceFiles(this.app);
	}

	getItemText(item: TFile): string {
		return sourceDisplayName(item);
	}

	onChooseItem(item: TFile): void {
		this.onChoose(item);
	}
}

export interface ParsedPageInput {
	raw: string;
	numeric: number | null;
}

export function parsePageInput(input: string): ParsedPageInput {
	const trimmed = input.trim();
	if (!trimmed) return { raw: "", numeric: null };

	// Try to extract a numeric page count from common formats
	// "23" → 23
	const pureNumber = /^\d+$/.exec(trimmed);
	if (pureNumber) return { raw: trimmed, numeric: parseInt(trimmed, 10) };

	// "pp. 45-67" or "p. 45-67" or "pages 45-67" → 67-45 = 22
	const rangeMatch = /(?:pp?\.?\s*|pages?\s+)(\d+)\s*[-–]\s*(\d+)/i.exec(trimmed);
	if (rangeMatch) {
		const start = parseInt(rangeMatch[1]!, 10);
		const end = parseInt(rangeMatch[2]!, 10);
		if (end > start) return { raw: trimmed, numeric: end - start };
	}

	// "45-67" bare range
	const bareRange = /^(\d+)\s*[-–]\s*(\d+)$/.exec(trimmed);
	if (bareRange) {
		const start = parseInt(bareRange[1]!, 10);
		const end = parseInt(bareRange[2]!, 10);
		if (end > start) return { raw: trimmed, numeric: end - start };
	}

	// Anything else (e.g. "Chapter 3", "the Hayek section") → keep raw, no numeric
	return { raw: trimmed, numeric: null };
}
