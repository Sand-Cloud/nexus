import { App, Notice, PluginSettingTab, Setting } from "obsidian";
import type NexusRewardsPlugin from "./main";

export class NexusRewardsSettingTab extends PluginSettingTab {
	plugin: NexusRewardsPlugin;

	constructor(app: App, plugin: NexusRewardsPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName("Celebration sounds")
			.setDesc("Play a short chime on level-ups and major milestones.")
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.soundEnabled)
				.onChange(async (value) => {
					this.plugin.settings.soundEnabled = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName("Show level titles")
			.setDesc("Display academic-themed titles (Scholar, Polymath, etc.) alongside your level number.")
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.showLevelTitles)
				.onChange(async (value) => {
					this.plugin.settings.showLevelTitles = value;
					await this.plugin.saveSettings();
				}));

		containerEl.createEl("h6", { text: "Folder paths" });

		new Setting(containerEl)
			.setName("Inbox folder")
			.setDesc("Must match the inbox folder configured in Nexus Core.")
			.addText(text => text
				.setValue(this.plugin.settings.inboxFolder)
				.onChange(async (value) => {
					this.plugin.settings.inboxFolder = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName("Concepts folder")
			.setDesc("Must match the concepts folder configured in Nexus Core.")
			.addText(text => text
				.setValue(this.plugin.settings.conceptsFolder)
				.onChange(async (value) => {
					this.plugin.settings.conceptsFolder = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName("Sources folder")
			.setDesc("Must match the sources folder configured in Nexus Core.")
			.addText(text => text
				.setValue(this.plugin.settings.sourcesFolder)
				.onChange(async (value) => {
					this.plugin.settings.sourcesFolder = value;
					await this.plugin.saveSettings();
				}));

		containerEl.createEl("h6", { text: "Debug" });

		new Setting(containerEl)
			.setName("Reset milestones")
			.setDesc("Clear all milestone progress. Milestones will re-trigger as conditions are met.")
			.addButton(btn => btn
				.setButtonText("Reset")
				.setWarning()
				.onClick(async () => {
					this.plugin.settings.firedMilestones = {};
					await this.plugin.saveSettings();
					new Notice("Milestones reset.");
				}));

		new Setting(containerEl)
			.setName("Privacy")
			.setDesc("Nexus Rewards is read-only. It never writes to points.json, habit logs, or vault files. The Private/ folder is never read or indexed.")
			.setDisabled(true);
	}
}
