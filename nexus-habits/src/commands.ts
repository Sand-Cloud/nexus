import { CMD_LOG_READING, CMD_LOG_HABIT, CMD_CREATE_HABIT } from "./constants";
import { ReadingModal } from "./reading-modal";
import { HabitLogModal } from "./habit-log-modal";
import { HabitWizardModal } from "./habit-wizard";
import type NexusHabitsPlugin from "./main";

export function registerCommands(plugin: NexusHabitsPlugin): void {
	plugin.addCommand({
		id: CMD_LOG_READING,
		name: "Log reading session",
		callback: () => {
			new ReadingModal(plugin.app, plugin).open();
		},
	});

	plugin.addCommand({
		id: CMD_LOG_HABIT,
		name: "Log habit",
		callback: () => {
			new HabitLogModal(plugin.app, plugin).open();
		},
	});

	plugin.addCommand({
		id: CMD_CREATE_HABIT,
		name: "Create new habit",
		callback: () => {
			new HabitWizardModal(plugin.app, plugin).open();
		},
	});
}
