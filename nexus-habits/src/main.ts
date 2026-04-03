import { Plugin } from "obsidian";
import { NexusHabitsSettings, DEFAULT_SETTINGS } from "./types";
import { NexusHabitsSettingTab } from "./settings";
import { registerCommands } from "./commands";
import { ReadingModal } from "./reading-modal";
import { ensureFolderExists } from "./utils";
import {
	NEXUS_FOLDER,
	HABITS_FOLDER,
	READING_FOLDER,
} from "./constants";

export default class NexusHabitsPlugin extends Plugin {
	settings: NexusHabitsSettings = DEFAULT_SETTINGS;

	async onload() {
		await this.loadSettings();
		await this.ensureFolders();

		registerCommands(this);

		this.addRibbonIcon("book-open", "Log reading session", () => {
			new ReadingModal(this.app, this).open();
		});

		this.addSettingTab(new NexusHabitsSettingTab(this.app, this));
	}

	private async ensureFolders() {
		await ensureFolderExists(this.app, NEXUS_FOLDER);
		await ensureFolderExists(this.app, HABITS_FOLDER);
		await ensureFolderExists(this.app, READING_FOLDER);

		// Create folders for existing custom habits
		for (const habit of this.settings.habits) {
			await ensureFolderExists(this.app, `${HABITS_FOLDER}/${habit.id}`);
		}
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData() as Partial<NexusHabitsSettings>);
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}
