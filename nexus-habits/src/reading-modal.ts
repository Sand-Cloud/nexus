import { App, Modal, Notice, TFile } from "obsidian";
import { SourceSuggestModal, sourceDisplayName, sourceWikilink } from "./sources";
import { createStarRating } from "./star-rating";
import { createTimerWidget, TimerWidgetResult } from "./timer-widget";
import { writeReadingSession } from "./reading-store";
import { awardPoints } from "./points-store";
import { showPointsToast } from "./toast";
import { todayISO } from "./utils";
import { ReadingSessionData } from "./types";
import type NexusHabitsPlugin from "./main";

export class ReadingModal extends Modal {
	private plugin: NexusHabitsPlugin;
	private selectedSource: TFile | null = null;
	private sourceDisplay: HTMLElement | null = null;
	private timer: TimerWidgetResult | null = null;
	private durationMinutes = 0;
	private pagesInput: HTMLInputElement | null = null;
	private qualityValue = 3;
	private takeawayInput: HTMLInputElement | null = null;
	private extendedNotesArea: HTMLTextAreaElement | null = null;
	private submitBtn: HTMLButtonElement | null = null;

	constructor(app: App, plugin: NexusHabitsPlugin) {
		super(app);
		this.plugin = plugin;
	}

	onOpen() {
		const { contentEl } = this;
		contentEl.addClass("nexus-habits-modal", "nexus-reading-modal");

		// Continue last source button (PSY-05)
		const lastSource = this.plugin.settings.lastReadingSource;
		if (lastSource) {
			const lastFile = this.app.vault.getAbstractFileByPath(lastSource);
			if (lastFile instanceof TFile) {
				const continueBtn = contentEl.createEl("button", {
					cls: "nexus-continue-source",
					text: `Continue: ${lastFile.basename}`,
					attr: { type: "button" },
				});
				continueBtn.addEventListener("click", () => {
					this.selectSource(lastFile as TFile);
				});
			}
		}

		// Source picker
		const sourceRow = contentEl.createDiv({ cls: "nexus-field-row" });
		sourceRow.createEl("label", { text: "Source", cls: "nexus-field-label" });
		const sourceRight = sourceRow.createDiv({ cls: "nexus-field-right" });
		this.sourceDisplay = sourceRight.createEl("span", {
			text: "None selected",
			cls: "nexus-source-display",
		});
		const pickBtn = sourceRight.createEl("button", {
			text: "Pick",
			cls: "nexus-pick-source-btn",
			attr: { type: "button" },
		});
		pickBtn.addEventListener("click", () => {
			new SourceSuggestModal(this.app, (file) => {
				this.selectSource(file);
			}).open();
		});

		// Timer (PSY-01: timer-only, no text input)
		const timerRow = contentEl.createDiv({ cls: "nexus-field-row nexus-timer-row" });
		timerRow.createEl("label", { text: "Duration", cls: "nexus-field-label" });
		this.timer = createTimerWidget(timerRow, (minutes) => {
			this.durationMinutes = minutes;
		});

		// Pages input (PSY-02: fuzzy input)
		const pagesRow = contentEl.createDiv({ cls: "nexus-field-row" });
		pagesRow.createEl("label", { text: "Pages", cls: "nexus-field-label" });
		this.pagesInput = pagesRow.createEl("input", {
			cls: "nexus-pages-input",
			attr: {
				type: "text",
				placeholder: 'e.g. "pp. 45-67", "Chapter 3", "23"',
			},
		});

		// Quality rating (PSY-03: 5-star, default 3)
		const qualityRow = contentEl.createDiv({ cls: "nexus-field-row" });
		qualityRow.createEl("label", { text: "Quality", cls: "nexus-field-label" });
		createStarRating(qualityRow, 3, (val) => {
			this.qualityValue = val;
		});

		// Takeaway (PSY-04: only required field)
		const takeawayRow = contentEl.createDiv({ cls: "nexus-field-row" });
		takeawayRow.createEl("label", { text: "Takeaway *", cls: "nexus-field-label" });
		this.takeawayInput = takeawayRow.createEl("input", {
			cls: "nexus-takeaway-input",
			attr: {
				type: "text",
				placeholder: "One-line insight from this session",
			},
		});

		// Extended notes (optional, earns note length bonus)
		const notesRow = contentEl.createDiv({ cls: "nexus-field-row nexus-notes-row" });
		notesRow.createEl("label", { text: "Notes", cls: "nexus-field-label" });
		this.extendedNotesArea = notesRow.createEl("textarea", {
			cls: "nexus-extended-notes",
			attr: {
				placeholder: "Optional extended notes (earns bonus points)",
				rows: "4",
			},
		});

		// Submit button (MOB-09: bottom-aligned)
		const submitRow = contentEl.createDiv({ cls: "nexus-submit-row" });
		this.submitBtn = submitRow.createEl("button", {
			cls: "nexus-submit-btn",
			text: "Log Reading Session",
			attr: { type: "button" },
		});
		this.submitBtn.addEventListener("click", () => {
			this.handleSubmit();
		});
	}

	private selectSource(file: TFile) {
		this.selectedSource = file;
		if (this.sourceDisplay) {
			this.sourceDisplay.setText(sourceDisplayName(file));
		}
	}

	private async handleSubmit() {
		// Validate required fields
		if (!this.selectedSource) {
			new Notice("Please select a source.");
			return;
		}
		const takeaway = this.takeawayInput?.value.trim() ?? "";
		if (!takeaway) {
			new Notice("Please enter a takeaway.");
			this.takeawayInput?.focus();
			return;
		}

		// Stop timer if still running
		if (this.timer?.isRunning()) {
			// Force stop — captures current elapsed
			this.timer.destroy();
			this.durationMinutes = this.timer.getElapsedMinutes();
		}

		const extendedNotes = this.extendedNotesArea?.value ?? "";
		const pages = this.pagesInput?.value ?? "";

		const data: ReadingSessionData = {
			source: sourceWikilink(this.selectedSource),
			date: todayISO(),
			durationMinutes: this.durationMinutes,
			pages: pages,
			quality: this.qualityValue,
			takeaway: takeaway,
			extendedNotes: extendedNotes,
			notesLength: extendedNotes.length,
			pointsEarned: 0, // Will be set by points system integration
		};

		try {
			// Award points before writing (to get the total for frontmatter)
			const pointsResult = await awardPoints(
				this.app,
				"reading",
				this.durationMinutes,
				this.qualityValue,
				extendedNotes.length,
				false,
			);
			data.pointsEarned = pointsResult.breakdown.total;

			await writeReadingSession(this.app, data);

			// Save last source for "Continue" button
			this.plugin.settings.lastReadingSource = this.selectedSource.path;
			await this.plugin.saveSettings();

			if (this.plugin.settings.showPointsToast) {
				showPointsToast(pointsResult);
			}
			this.close();
		} catch (err) {
			new Notice("Failed to log reading session. Check console.");
			console.error("nexus-habits: reading session write failed", err);
		}
	}

	onClose() {
		this.timer?.destroy();
		this.contentEl.empty();
	}
}
