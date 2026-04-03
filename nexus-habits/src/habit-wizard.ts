import { App, Modal, Notice, Setting } from "obsidian";
import { PRESET_TEMPLATES, HabitTemplate, addHabit } from "./habit-store";
import { HABITS_FOLDER } from "./constants";
import { ensureFolderExists } from "./utils";
import type NexusHabitsPlugin from "./main";

type WizardStep = "name" | "type" | "unit" | "goal" | "confirm";

export class HabitWizardModal extends Modal {
	private plugin: NexusHabitsPlugin;
	private step: WizardStep = "name";
	private habitName = "";
	private trackingType: "session" | "goal" | "both" = "session";
	private unit = "";
	private goalEnabled = false;
	private goalTarget = 10;
	private goalCadence: "daily" | "weekly" | "monthly" | "total" = "weekly";

	constructor(app: App, plugin: NexusHabitsPlugin) {
		super(app);
		this.plugin = plugin;
	}

	onOpen() {
		this.renderStep();
	}

	private renderStep() {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass("nexus-habits-modal", "nexus-wizard-modal");

		switch (this.step) {
			case "name": this.renderNameStep(); break;
			case "type": this.renderTypeStep(); break;
			case "unit": this.renderUnitStep(); break;
			case "goal": this.renderGoalStep(); break;
			case "confirm": this.renderConfirmStep(); break;
		}
	}

	private renderNameStep() {
		const { contentEl } = this;
		contentEl.createEl("h3", { text: "Create a Habit" });
		contentEl.createEl("p", {
			text: "Start from a template or enter a custom name.",
			cls: "nexus-wizard-subtitle",
		});

		// Preset template buttons (PSY-07)
		const templateGrid = contentEl.createDiv({ cls: "nexus-template-grid" });
		for (const tmpl of PRESET_TEMPLATES) {
			const btn = templateGrid.createEl("button", {
				text: tmpl.name,
				cls: "nexus-template-btn",
				attr: { type: "button" },
			});
			btn.addEventListener("click", () => {
				this.habitName = tmpl.name;
				this.trackingType = tmpl.trackingType;
				this.unit = tmpl.unit;
				if (tmpl.goal) {
					this.goalEnabled = true;
					this.goalTarget = tmpl.goal.target;
					this.goalCadence = tmpl.goal.cadence;
				}
				// Skip ahead to confirm since template fills everything
				this.step = "confirm";
				this.renderStep();
			});
		}

		contentEl.createEl("hr");

		const nameInput = contentEl.createEl("input", {
			cls: "nexus-wizard-name-input",
			attr: { type: "text", placeholder: "Or type a custom habit name..." },
		});
		nameInput.value = this.habitName;
		nameInput.addEventListener("input", () => {
			this.habitName = nameInput.value;
		});

		this.renderNav(null, "type", () => {
			if (!this.habitName.trim()) {
				new Notice("Please enter a habit name.");
				return false;
			}
			return true;
		});
	}

	private renderTypeStep() {
		const { contentEl } = this;
		contentEl.createEl("h3", { text: "Tracking Type" });
		contentEl.createEl("p", {
			text: "How do you want to track this habit?",
			cls: "nexus-wizard-subtitle",
		});

		const options: { value: "session" | "goal" | "both"; label: string; desc: string }[] = [
			{ value: "session", label: "Session-based", desc: "Track time spent (duration + quality)" },
			{ value: "goal", label: "Goal-based", desc: "Track a numeric value toward a target" },
			{ value: "both", label: "Both", desc: "Track sessions with a goal target" },
		];

		for (const opt of options) {
			const row = contentEl.createDiv({
				cls: `nexus-type-option ${this.trackingType === opt.value ? "nexus-type-selected" : ""}`,
			});
			row.createEl("strong", { text: opt.label });
			row.createEl("span", { text: ` — ${opt.desc}`, cls: "nexus-type-desc" });
			row.addEventListener("click", () => {
				this.trackingType = opt.value;
				this.renderStep(); // re-render to update selection
			});
		}

		this.renderNav("name", "unit");
	}

	private renderUnitStep() {
		const { contentEl } = this;
		contentEl.createEl("h3", { text: "Measurement Unit" });
		contentEl.createEl("p", {
			text: "What are you measuring? (e.g. pages, reps, minutes, words)",
			cls: "nexus-wizard-subtitle",
		});

		const unitInput = contentEl.createEl("input", {
			cls: "nexus-wizard-unit-input",
			attr: { type: "text", placeholder: "e.g. pages, reps, minutes" },
		});
		unitInput.value = this.unit;
		unitInput.addEventListener("input", () => {
			this.unit = unitInput.value;
		});

		this.renderNav("type", "goal", () => {
			if (!this.unit.trim()) {
				new Notice("Please enter a unit.");
				return false;
			}
			return true;
		});
	}

	private renderGoalStep() {
		const { contentEl } = this;
		contentEl.createEl("h3", { text: "Goal (Optional)" });

		new Setting(contentEl)
			.setName("Set a goal?")
			.addToggle(toggle => toggle
				.setValue(this.goalEnabled)
				.onChange((val) => {
					this.goalEnabled = val;
					this.renderStep();
				}));

		if (this.goalEnabled) {
			new Setting(contentEl)
				.setName("Target")
				.setDesc(`How many ${this.unit}?`)
				.addText(text => text
					.setValue(String(this.goalTarget))
					.onChange((val) => {
						const n = parseInt(val, 10);
						if (!isNaN(n) && n > 0) this.goalTarget = n;
					}));

			// PSY-08: default weekly cadence
			new Setting(contentEl)
				.setName("Cadence")
				.addDropdown(dd => dd
					.addOption("daily", "Daily")
					.addOption("weekly", "Weekly")
					.addOption("monthly", "Monthly")
					.addOption("total", "Total (no deadline)")
					.setValue(this.goalCadence)
					.onChange((val) => {
						this.goalCadence = val as "daily" | "weekly" | "monthly" | "total";
					}));
		}

		this.renderNav("unit", "confirm");
	}

	private renderConfirmStep() {
		const { contentEl } = this;
		contentEl.createEl("h3", { text: "Confirm" });

		const summary = contentEl.createDiv({ cls: "nexus-wizard-summary" });
		summary.createEl("p", { text: `Name: ${this.habitName}` });
		summary.createEl("p", { text: `Type: ${this.trackingType}` });
		summary.createEl("p", { text: `Unit: ${this.unit}` });
		if (this.goalEnabled) {
			summary.createEl("p", { text: `Goal: ${this.goalTarget} ${this.unit} / ${this.goalCadence}` });
		}

		const nav = contentEl.createDiv({ cls: "nexus-wizard-nav" });
		const backBtn = nav.createEl("button", {
			text: "Back",
			cls: "nexus-wizard-back",
			attr: { type: "button" },
		});
		backBtn.addEventListener("click", () => {
			this.step = "goal";
			this.renderStep();
		});

		const createBtn = nav.createEl("button", {
			text: "Create Habit",
			cls: "nexus-submit-btn",
			attr: { type: "button" },
		});
		createBtn.addEventListener("click", () => this.handleCreate());
	}

	private async handleCreate() {
		const template: HabitTemplate = {
			name: this.habitName.trim(),
			trackingType: this.trackingType,
			unit: this.unit.trim(),
		};
		if (this.goalEnabled) {
			template.goal = { target: this.goalTarget, cadence: this.goalCadence };
		}

		try {
			const habit = await addHabit(this.plugin, template);
			await ensureFolderExists(this.app, `${HABITS_FOLDER}/${habit.id}`);
			new Notice(`Habit "${habit.name}" created.`);
			this.close();
		} catch (err) {
			new Notice("Failed to create habit. Check console.");
			console.error("nexus-habits: habit creation failed", err);
		}
	}

	private renderNav(
		backStep: WizardStep | null,
		nextStep: WizardStep,
		validate?: () => boolean,
	) {
		const nav = this.contentEl.createDiv({ cls: "nexus-wizard-nav" });

		if (backStep) {
			const backBtn = nav.createEl("button", {
				text: "Back",
				cls: "nexus-wizard-back",
				attr: { type: "button" },
			});
			backBtn.addEventListener("click", () => {
				this.step = backStep;
				this.renderStep();
			});
		}

		const nextBtn = nav.createEl("button", {
			text: "Next",
			cls: "nexus-wizard-next",
			attr: { type: "button" },
		});
		nextBtn.addEventListener("click", () => {
			if (validate && !validate()) return;
			this.step = nextStep;
			this.renderStep();
		});
	}

	onClose() {
		this.contentEl.empty();
	}
}
