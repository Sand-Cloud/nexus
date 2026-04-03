import {App, PluginSettingTab, Setting} from "obsidian";
import type NexusCorePlugin from "./main";
import {INBOX_FOLDER, SOURCES_FOLDER, CONCEPTS_FOLDER, PRIVATE_FOLDER} from "./constants";

export interface NexusCoreSettings {
	inboxFolder: string;
	sourcesFolder: string;
	conceptsFolder: string;
	showFocusMode: boolean;
	captureDraft: string;
}

export const DEFAULT_SETTINGS: NexusCoreSettings = {
	inboxFolder: INBOX_FOLDER,
	sourcesFolder: SOURCES_FOLDER,
	conceptsFolder: CONCEPTS_FOLDER,
	showFocusMode: true,
	captureDraft: "",
};

export class NexusCoreSettingTab extends PluginSettingTab {
	plugin: NexusCorePlugin;

	constructor(app: App, plugin: NexusCorePlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const {containerEl} = this;
		containerEl.empty();

		containerEl.createEl("h2", {text: "Nexus Core"});

		new Setting(containerEl)
			.setName("Inbox folder")
			.setDesc("Where captured thoughts land.")
			.addText(text => text
				.setPlaceholder(INBOX_FOLDER)
				.setValue(this.plugin.settings.inboxFolder)
				.onChange(async (value) => {
					this.plugin.settings.inboxFolder = value || INBOX_FOLDER;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName("Sources folder")
			.setDesc("Where literature notes are stored.")
			.addText(text => text
				.setPlaceholder(SOURCES_FOLDER)
				.setValue(this.plugin.settings.sourcesFolder)
				.onChange(async (value) => {
					this.plugin.settings.sourcesFolder = value || SOURCES_FOLDER;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName("Concepts folder")
			.setDesc("Where idea pages are stored.")
			.addText(text => text
				.setPlaceholder(CONCEPTS_FOLDER)
				.setValue(this.plugin.settings.conceptsFolder)
				.onChange(async (value) => {
					this.plugin.settings.conceptsFolder = value || CONCEPTS_FOLDER;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName("Private folder")
			.setDesc("Hard exclusion — Nexus never reads or processes files in this folder.")
			.addText(text => text
				.setValue(PRIVATE_FOLDER)
				.setDisabled(true));

		new Setting(containerEl)
			.setName("Focus mode")
			.setDesc("Show inbox items one at a time instead of a full list.")
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.showFocusMode)
				.onChange(async (value) => {
					this.plugin.settings.showFocusMode = value;
					await this.plugin.saveSettings();
				}));
	}
}
