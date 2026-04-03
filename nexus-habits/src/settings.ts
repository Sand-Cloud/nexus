import { App, PluginSettingTab, Setting } from "obsidian";
import type NexusHabitsPlugin from "./main";
import { DEFAULT_SETTINGS } from "./types";
import type { NexusHabitsSettings } from "./types";

export type { NexusHabitsSettings };
export { DEFAULT_SETTINGS };

export class NexusHabitsSettingTab extends PluginSettingTab {
	plugin: NexusHabitsPlugin;

	constructor(app: App, plugin: NexusHabitsPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl("h2", { text: "Nexus Habits" });

		new Setting(containerEl)
			.setName("Default quality rating")
			.setDesc("Pre-selected star rating for new log entries (1-5)")
			.addSlider(slider => slider
				.setLimits(1, 5, 1)
				.setValue(this.plugin.settings.defaultQuality)
				.setDynamicTooltip()
				.onChange(async (value) => {
					this.plugin.settings.defaultQuality = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName("Show points toast")
			.setDesc("Show a notification with points earned after logging")
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.showPointsToast)
				.onChange(async (value) => {
					this.plugin.settings.showPointsToast = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName("Privacy")
			.setDesc("The Private/ folder is never read or indexed by Nexus Habits.")
			.setDisabled(true);
	}
}
