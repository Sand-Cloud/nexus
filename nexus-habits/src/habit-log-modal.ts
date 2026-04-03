import { App, Modal, Notice } from "obsidian";
import { HabitDefinition, HabitLogData } from "./types";
import { createStarRating } from "./star-rating";
import { createTimerWidget, TimerWidgetResult } from "./timer-widget";
import { writeHabitLog, getLastLogDate, daysSince } from "./habit-log-store";
import { awardPoints } from "./points-store";
import { showPointsToast } from "./toast";
import { todayISO } from "./utils";
import type NexusHabitsPlugin from "./main";

export class HabitLogModal extends Modal {
	private plugin: NexusHabitsPlugin;
	private selectedHabit: HabitDefinition | null = null;
	private timer: TimerWidgetResult | null = null;
	private durationMinutes = 0;
	private valueInput: HTMLInputElement | null = null;
	private qualityValue = 3;
	private notesArea: HTMLTextAreaElement | null = null;

	constructor(app: App, plugin: NexusHabitsPlugin) {
		super(app);
		this.plugin = plugin;
	}

	onOpen() {
		const habits = this.plugin.settings.habits;
		if (habits.length === 0) {
			this.contentEl.createEl("p", { text: "No habits created yet. Use 'Create new habit' first." });
			const createBtn = this.contentEl.createEl("button", {
				text: "Create Habit",
				cls: "nexus-submit-btn",
				attr: { type: "button" },
			});
			createBtn.addEventListener("click", () => {
				this.close();
				const { HabitWizardModal } = require("./habit-wizard");
				new HabitWizardModal(this.app, this.plugin).open();
			});
			return;
		}

		if (habits.length === 1) {
			this.selectedHabit = habits[0]!;
			this.renderLogForm();
		} else {
			this.renderHabitPicker(habits);
		}
	}

	private async renderHabitPicker(habits: HabitDefinition[]) {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass("nexus-habits-modal");
		contentEl.createEl("h3", { text: "Pick a Habit" });

		for (const habit of habits) {
			const row = contentEl.createDiv({ cls: "nexus-habit-picker-item" });
			const nameEl = row.createEl("strong", { text: habit.name });

			// PSY-10: "Last logged X days ago"
			const lastDate = await getLastLogDate(this.app, habit.id);
			if (lastDate) {
				const days = daysSince(lastDate);
				const label = days === 0 ? "today" : days === 1 ? "yesterday" : `${days} days ago`;
				row.createEl("span", {
					text: ` — last logged ${label}`,
					cls: "nexus-habit-last-logged",
				});
			} else {
				row.createEl("span", {
					text: " — never logged",
					cls: "nexus-habit-last-logged",
				});
			}

			row.addEventListener("click", () => {
				this.selectedHabit = habit;
				this.renderLogForm();
			});
			// Ensure the name element doesn't eat the click
			nameEl.style.pointerEvents = "none";
		}
	}

	private renderLogForm() {
		if (!this.selectedHabit) return;
		const habit = this.selectedHabit;
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass("nexus-habits-modal");

		contentEl.createEl("h3", { text: `Log: ${habit.name}` });

		// Timer (for session-based or both)
		if (habit.trackingType === "session" || habit.trackingType === "both") {
			const timerRow = contentEl.createDiv({ cls: "nexus-field-row nexus-timer-row" });
			timerRow.createEl("label", { text: "Duration", cls: "nexus-field-label" });
			this.timer = createTimerWidget(timerRow, (minutes) => {
				this.durationMinutes = minutes;
			});
		}

		// Value input (for goal-based or both)
		if (habit.trackingType === "goal" || habit.trackingType === "both") {
			const valueRow = contentEl.createDiv({ cls: "nexus-field-row" });
			valueRow.createEl("label", { text: habit.unit, cls: "nexus-field-label" });
			this.valueInput = valueRow.createEl("input", {
				cls: "nexus-value-input",
				attr: {
					type: "number",
					placeholder: `How many ${habit.unit}?`,
					min: "0",
				},
			});
		}

		// Quality rating
		const qualityRow = contentEl.createDiv({ cls: "nexus-field-row" });
		qualityRow.createEl("label", { text: "Quality", cls: "nexus-field-label" });
		createStarRating(qualityRow, this.plugin.settings.defaultQuality, (val) => {
			this.qualityValue = val;
		});

		// Notes
		const notesRow = contentEl.createDiv({ cls: "nexus-field-row nexus-notes-row" });
		notesRow.createEl("label", { text: "Notes", cls: "nexus-field-label" });
		this.notesArea = notesRow.createEl("textarea", {
			cls: "nexus-extended-notes",
			attr: { placeholder: "Optional notes (earns bonus points)", rows: "3" },
		});

		// Submit (MOB-09: bottom-aligned)
		const submitRow = contentEl.createDiv({ cls: "nexus-submit-row" });
		const submitBtn = submitRow.createEl("button", {
			text: "Log",
			cls: "nexus-submit-btn",
			attr: { type: "button" },
		});
		submitBtn.addEventListener("click", () => this.handleSubmit());
	}

	private async handleSubmit() {
		if (!this.selectedHabit) return;

		// Stop timer if running
		if (this.timer?.isRunning()) {
			this.timer.destroy();
			this.durationMinutes = this.timer.getElapsedMinutes();
		}

		const value = this.valueInput ? parseFloat(this.valueInput.value) || 0 : 0;
		const notes = this.notesArea?.value ?? "";

		const data: HabitLogData = {
			habitId: this.selectedHabit.id,
			habitName: this.selectedHabit.name,
			date: todayISO(),
			durationMinutes: this.durationMinutes,
			value: value,
			quality: this.qualityValue,
			notes: notes,
			docLink: "",
			notesLength: notes.length,
			pointsEarned: 0, // Will be set by points integration
		};

		try {
			// Award points
			const pointsResult = await awardPoints(
				this.app,
				this.selectedHabit.id,
				this.durationMinutes,
				this.qualityValue,
				notes.length,
				false, // goal completion checked separately in future
			);
			data.pointsEarned = pointsResult.breakdown.total;

			await writeHabitLog(this.app, data);

			if (this.plugin.settings.showPointsToast) {
				showPointsToast(pointsResult);
			}
			this.close();
		} catch (err) {
			new Notice("Failed to log habit. Check console.");
			console.error("nexus-habits: habit log failed", err);
		}
	}

	onClose() {
		this.timer?.destroy();
		this.contentEl.empty();
	}
}
