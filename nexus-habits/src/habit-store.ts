import { HabitDefinition } from "./types";
import { todayISO } from "./utils";
import type NexusHabitsPlugin from "./main";

export interface HabitTemplate {
	name: string;
	trackingType: "session" | "goal" | "both";
	unit: string;
	goal?: { target: number; cadence: "daily" | "weekly" | "monthly" | "total" };
}

export const PRESET_TEMPLATES: HabitTemplate[] = [
	{ name: "Reading", trackingType: "both", unit: "pages", goal: { target: 30, cadence: "weekly" } },
	{ name: "Exercise", trackingType: "session", unit: "minutes" },
	{ name: "Writing", trackingType: "session", unit: "words" },
	{ name: "Study Session", trackingType: "session", unit: "minutes" },
	{ name: "Journaling", trackingType: "session", unit: "entries" },
];

function toId(name: string): string {
	return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export async function addHabit(plugin: NexusHabitsPlugin, template: HabitTemplate): Promise<HabitDefinition> {
	const habit: HabitDefinition = {
		id: toId(template.name),
		name: template.name,
		trackingType: template.trackingType,
		unit: template.unit,
		goal: template.goal,
		createdAt: todayISO(),
	};

	// Ensure unique ID
	const existing = plugin.settings.habits.map(h => h.id);
	if (existing.includes(habit.id)) {
		let suffix = 2;
		while (existing.includes(`${habit.id}-${suffix}`)) suffix++;
		habit.id = `${habit.id}-${suffix}`;
	}

	plugin.settings.habits.push(habit);
	await plugin.saveSettings();
	return habit;
}

export async function removeHabit(plugin: NexusHabitsPlugin, habitId: string): Promise<void> {
	plugin.settings.habits = plugin.settings.habits.filter(h => h.id !== habitId);
	await plugin.saveSettings();
}

export function getHabit(plugin: NexusHabitsPlugin, habitId: string): HabitDefinition | undefined {
	return plugin.settings.habits.find(h => h.id === habitId);
}
