import {App, Modal, Notice} from "obsidian";
import type NexusCorePlugin from "./main";
import {CAPTURE_BUFFER_PATH, NEXUS_FOLDER} from "./constants";
import {ensureFolderExists, generateCaptureFilename, sanitizeFilename} from "./utils";

export class CaptureModal extends Modal {
	private plugin: NexusCorePlugin;
	private titleInput: HTMLInputElement;
	private textarea: HTMLTextAreaElement;
	private charCount: HTMLSpanElement;
	private saveTimeout: ReturnType<typeof setTimeout> | null = null;

	constructor(app: App, plugin: NexusCorePlugin) {
		super(app);
		this.plugin = plugin;
	}

	onOpen() {
		const {contentEl} = this;
		contentEl.addClass("nexus-capture-modal");

		contentEl.createEl("h3", {text: "Capture a thought"});

		// Optional title — names the file for easy sorting. Leave blank for timestamp fallback.
		this.titleInput = contentEl.createEl("input", {
			cls: "nexus-capture-title-input",
			attr: {type: "text", placeholder: "Title (optional — for easy sorting)"},
		});

		this.textarea = contentEl.createEl("textarea", {
			cls: "nexus-capture-textarea",
			attr: {placeholder: "What's on your mind?", rows: "5"},
		});

		// Restore persisted draft
		if (this.plugin.settings.captureDraft) {
			this.textarea.value = this.plugin.settings.captureDraft;
		}

		// Character counter
		this.charCount = contentEl.createEl("span", {cls: "nexus-capture-charcount"});
		this.updateCharCount();

		// Draft preservation — debounced save on every keystroke
		this.textarea.addEventListener("input", () => {
			this.updateCharCount();
			this.debounceSaveDraft();
		});

		// Enter to submit, Shift+Enter for newline
		this.textarea.addEventListener("keydown", (e: KeyboardEvent) => {
			if (e.key === "Enter" && !e.shiftKey) {
				e.preventDefault();
				this.submitCapture();
			}
		});

		// Visible submit button for mobile
		const btnRow = contentEl.createDiv({cls: "nexus-capture-btn-row"});
		const submitBtn = btnRow.createEl("button", {text: "Capture", cls: "nexus-capture-submit"});
		submitBtn.addEventListener("click", () => this.submitCapture());

		// Auto-focus
		// Use setTimeout to ensure the modal is fully rendered before focusing
		setTimeout(() => this.textarea.focus(), 10);
	}

	onClose() {
		// Persist draft on close (do NOT clear — only clear on successful capture)
		if (this.textarea && this.textarea.value.trim()) {
			this.plugin.settings.captureDraft = this.textarea.value;
			void this.plugin.saveSettings();
		}
		if (this.saveTimeout) clearTimeout(this.saveTimeout);
		const {contentEl} = this;
		contentEl.empty();
	}

	private updateCharCount() {
		const len = this.textarea.value.length;
		this.charCount.setText(`${len} char${len !== 1 ? "s" : ""}`);
	}

	private debounceSaveDraft() {
		if (this.saveTimeout) clearTimeout(this.saveTimeout);
		this.saveTimeout = setTimeout(() => {
			this.plugin.settings.captureDraft = this.textarea.value;
			void this.plugin.saveSettings();
		}, 300);
	}

	private async submitCapture() {
		const text = this.textarea.value.trim();
		if (!text) {
			new Notice("Nothing to capture.");
			return;
		}

		const inboxFolder = this.plugin.settings.inboxFolder;
		const title = this.titleInput.value.trim();
		// Use title for filename when provided (easy sorting), fallback to timestamp
		const filename = title
			? `${sanitizeFilename(title)}.md`
			: generateCaptureFilename();
		const filePath = `${inboxFolder}/${filename}`;

		try {
			await ensureFolderExists(this.app, inboxFolder);
			await this.app.vault.create(filePath, text);

			// Toast fires AFTER confirmed write — FM-01
			new Notice("Captured \u2192 Inbox");

			// Clear draft only on success
			this.plugin.settings.captureDraft = "";
			await this.plugin.saveSettings();

			this.close();
		} catch (err) {
			// Save to capture buffer as fallback — FM-02
			new Notice("Capture failed \u2014 your text is saved in the draft buffer.");
			try {
				await ensureFolderExists(this.app, NEXUS_FOLDER);
				const timestamp = new Date().toISOString();
				const bufferEntry = `\n---\n**${timestamp}**\n${text}\n`;
				const existing = this.app.vault.getAbstractFileByPath(CAPTURE_BUFFER_PATH);
				if (existing) {
					await this.app.vault.adapter.append(CAPTURE_BUFFER_PATH, bufferEntry);
				} else {
					await this.app.vault.create(CAPTURE_BUFFER_PATH, bufferEntry);
				}
			} catch {
				// Last resort — at least the draft is still in settings
			}
			// Do NOT close modal on failure — let user retry or copy text
		}
	}
}
