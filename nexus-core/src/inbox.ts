import {App, FuzzySuggestModal, ItemView, Notice, TFile, WorkspaceLeaf, normalizePath} from "obsidian";
import type NexusCorePlugin from "./main";
import {INBOX_VIEW_TYPE} from "./constants";
import {isPrivatePath, ensureFolderExists, getEligibleFiles, generateSlug} from "./utils";
import {generateSourceTemplate, generateConceptTemplate, generateNoteTemplate} from "./templates";

type NoteType = "source" | "concept" | "note" | "private";

export class InboxView extends ItemView {
	private plugin: NexusCorePlugin;
	private inboxFiles: TFile[] = [];

	constructor(leaf: WorkspaceLeaf, plugin: NexusCorePlugin) {
		super(leaf);
		this.plugin = plugin;
	}

	getViewType(): string {
		return INBOX_VIEW_TYPE;
	}

	getDisplayText(): string {
		return "Inbox";
	}

	getIcon(): string {
		return "inbox";
	}

	async onOpen() {
		this.registerEvent(this.app.vault.on("create", () => this.refresh()));
		this.registerEvent(this.app.vault.on("delete", () => this.refresh()));
		this.registerEvent(this.app.vault.on("rename", () => this.refresh()));
		await this.refresh();
	}

	async onClose() {
		this.contentEl.empty();
	}

	async refresh() {
		const inboxFolder = normalizePath(this.plugin.settings.inboxFolder);
		this.inboxFiles = this.app.vault.getMarkdownFiles()
			.filter(f => {
				const dir = f.parent?.path ?? "";
				return normalizePath(dir) === inboxFolder;
			})
			.sort((a, b) => a.stat.ctime - b.stat.ctime); // oldest first

		this.renderView();
	}

	private renderView() {
		const {contentEl} = this;
		contentEl.empty();
		contentEl.addClass("nexus-inbox-view");

		if (this.inboxFiles.length === 0) {
			const empty = contentEl.createDiv({cls: "nexus-inbox-empty"});
			empty.createEl("p", {text: "Inbox clear."});
			empty.createEl("p", {text: "Capture a thought to get started.", cls: "nexus-inbox-empty-sub"});
			return;
		}

		if (this.plugin.settings.showFocusMode) {
			this.renderFocusMode(contentEl);
		} else {
			this.renderListMode(contentEl);
		}
	}

	private renderFocusMode(container: HTMLElement) {
		const total = this.inboxFiles.length;
		const minutes = Math.max(1, Math.round((total * 30) / 60));

		const header = container.createDiv({cls: "nexus-inbox-focus-header"});
		header.createEl("span", {text: `1 of ${total}`, cls: "nexus-inbox-counter"});
		header.createEl("span", {text: `~${minutes}min to clear`, cls: "nexus-inbox-time-estimate"});

		const file = this.inboxFiles[0];
		if (file) {
			this.renderInboxItem(container, file);
		}
	}

	private renderListMode(container: HTMLElement) {
		const header = container.createDiv({cls: "nexus-inbox-list-header"});
		header.createEl("span", {text: `${this.inboxFiles.length} items`});

		for (const file of this.inboxFiles) {
			this.renderInboxItem(container, file);
		}
	}

	private renderInboxItem(container: HTMLElement, file: TFile) {
		const card = container.createDiv({cls: "nexus-inbox-item"});

		// Title = filename without extension
		const title = file.basename;
		card.createEl("div", {text: title, cls: "nexus-inbox-item-title"});

		// Date
		const date = new Date(file.stat.ctime);
		card.createEl("div", {
			text: date.toLocaleDateString(undefined, {month: "short", day: "numeric", hour: "2-digit", minute: "2-digit"}),
			cls: "nexus-inbox-item-date",
		});

		// Preview — click to open
		card.addEventListener("click", (e) => {
			if ((e.target as HTMLElement).closest(".nexus-inbox-actions")) return;
			void this.app.workspace.openLinkText(file.path, "", false);
		});

		// Action buttons
		const actions = card.createDiv({cls: "nexus-inbox-actions"});

		const promoteBtn = actions.createEl("button", {text: "Promote", cls: "nexus-inbox-btn nexus-inbox-btn-promote"});
		promoteBtn.addEventListener("click", () => this.startPromote(file, card));

		const linkBtn = actions.createEl("button", {text: "Link", cls: "nexus-inbox-btn nexus-inbox-btn-link"});
		linkBtn.addEventListener("click", () => this.startLink(file));

		const discardBtn = actions.createEl("button", {text: "Discard", cls: "nexus-inbox-btn nexus-inbox-btn-discard"});
		discardBtn.addEventListener("click", () => this.discardItem(file));
	}

	private startPromote(file: TFile, card: HTMLElement) {
		// Two-step promote: type selection, then title input

		// Remove any existing promote UI on this card
		card.querySelector(".nexus-promote-flow")?.remove();

		const flow = card.createDiv({cls: "nexus-promote-flow"});

		// Step 1: type selector
		const typeRow = flow.createDiv({cls: "nexus-promote-types"});
		const types: {label: string; value: NoteType}[] = [
			{label: "Concept", value: "concept"},
			{label: "Source", value: "source"},
			{label: "Note", value: "note"},
			{label: "Private", value: "private"},
		];

		let selectedType: NoteType = "concept"; // default per IA-01

		for (const t of types) {
			const btn = typeRow.createEl("button", {
				text: t.label,
				cls: `nexus-promote-type-btn${t.value === selectedType ? " is-active" : ""}`,
			});
			btn.addEventListener("click", () => {
				selectedType = t.value;
				typeRow.querySelectorAll(".nexus-promote-type-btn").forEach(b => b.removeClass("is-active"));
				btn.addClass("is-active");
			});
		}

		// Step 2: optional subfolder (for Concepts — acts like a notebook)
		const subfolderRow = flow.createDiv({cls: "nexus-promote-subfolder-row"});
		const subfolderInput = subfolderRow.createEl("input", {
			type: "text",
			cls: "nexus-promote-subfolder-input",
			attr: {placeholder: "Subfolder (optional, e.g. Philosophy, Econ)"},
		});

		// Step 3: title input
		const titleRow = flow.createDiv({cls: "nexus-promote-title-row"});
		const titleInput = titleRow.createEl("input", {
			type: "text",
			cls: "nexus-promote-title-input",
			attr: {placeholder: "Title"},
			value: file.basename,
		});

		const confirmBtn = titleRow.createEl("button", {text: "Go", cls: "nexus-promote-confirm"});

		const doPromote = () => void this.executePromote(
			file,
			selectedType,
			titleInput.value.trim(),
			subfolderInput.value.trim(),
		);

		confirmBtn.addEventListener("click", doPromote);
		titleInput.addEventListener("keydown", (e: KeyboardEvent) => {
			if (e.key === "Enter") doPromote();
			if (e.key === "Escape") flow.remove();
		});

		setTimeout(() => titleInput.focus(), 10);
	}

	private async executePromote(file: TFile, type: NoteType, title: string, subfolder?: string) {
		if (!title) {
			new Notice("Enter a title.");
			return;
		}

		const captureText = await this.app.vault.read(file);
		let targetFolder: string;
		let content: string;

		// Generate a collision-free slug
		const baseSlug = generateSlug(title);
		const existingSlugs = new Set<string>();
		for (const f of this.app.vault.getMarkdownFiles()) {
			const slug = this.app.metadataCache.getFileCache(f)?.frontmatter?.slug;
			if (typeof slug === "string") existingSlugs.add(slug);
		}
		let slug = baseSlug;
		if (existingSlugs.has(slug)) {
			let n = 2;
			while (existingSlugs.has(`${slug}-${n}`)) n++;
			slug = `${baseSlug}-${n}`;
		}

		switch (type) {
			case "source":
				targetFolder = this.plugin.settings.sourcesFolder;
				content = generateSourceTemplate(title, captureText, slug);
				break;
			case "concept":
				targetFolder = this.plugin.settings.conceptsFolder;
				content = generateConceptTemplate(title, captureText, slug);
				break;
			case "private":
				targetFolder = "Private";
				content = generateNoteTemplate(title, captureText, slug);
				break;
			default:
				targetFolder = "";
				content = generateNoteTemplate(title, captureText, slug);
				break;
		}

		// Append subfolder if provided (e.g. Concepts/Philosophy/)
		// Works for any type but most useful for Concepts (notebook grouping)
		if (subfolder && targetFolder) {
			targetFolder = `${targetFolder}/${subfolder}`;
		}

		try {
			if (targetFolder) {
				await ensureFolderExists(this.app, targetFolder);
			}
			const newPath = targetFolder ? `${targetFolder}/${title}.md` : `${title}.md`;
			await this.app.vault.create(newPath, content);
			await this.app.vault.delete(file);
			const label = subfolder ? `${type} → ${subfolder}` : type;
			new Notice(`Promoted to ${label}`);
			await this.app.workspace.openLinkText(newPath, "", false);
		} catch (err) {
			new Notice(`Promote failed: ${String(err)}`);
		}
	}

	private startLink(file: TFile) {
		const modal = new LinkSuggestModal(this.app, this.plugin, file);
		modal.open();
	}

	private async discardItem(file: TFile) {
		try {
			await this.app.vault.trash(file, true);
			new Notice("Discarded");
		} catch (err) {
			new Notice(`Discard failed: ${String(err)}`);
		}
	}
}

class LinkSuggestModal extends FuzzySuggestModal<TFile> {
	private plugin: NexusCorePlugin;
	private sourceFile: TFile;

	constructor(app: App, plugin: NexusCorePlugin, sourceFile: TFile) {
		super(app);
		this.plugin = plugin;
		this.sourceFile = sourceFile;
		this.setPlaceholder("Link to...");
	}

	getItems(): TFile[] {
		return getEligibleFiles(this.app, true, this.plugin.settings.inboxFolder);
	}

	getItemText(item: TFile): string {
		return item.basename;
	}

	async onChooseItem(target: TFile) {
		try {
			const captureText = await this.app.vault.read(this.sourceFile);
			const existing = await this.app.vault.read(target);
			const appended = `${existing}\n\n> [!quote] Linked from inbox\n> ${captureText.split("\n").join("\n> ")}\n`;
			await this.app.vault.modify(target, appended);
			await this.app.vault.delete(this.sourceFile);
			new Notice(`Linked to ${target.basename}`);
		} catch (err) {
			new Notice(`Link failed: ${String(err)}`);
		}
	}
}
