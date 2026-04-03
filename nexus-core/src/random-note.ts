import {Notice} from "obsidian";
import type NexusCorePlugin from "./main";
import {RANDOM_NOTE_COMMAND_ID} from "./constants";
import {getEligibleFiles} from "./utils";

export function registerRandomNote(plugin: NexusCorePlugin) {
	const openRandom = async () => {
		const files = getEligibleFiles(plugin.app, true, plugin.settings.inboxFolder);
		if (files.length === 0) {
			new Notice("No notes to discover yet.");
			return;
		}
		const index = Math.floor(Math.random() * files.length);
		const file = files[index];
		if (file) {
			void plugin.app.workspace.openLinkText(file.path, "", "tab");
			// Write marker for nexus-rewards "Serendipity" milestone
			const markerPath = "_nexus/random-note-used.json";
			if (!plugin.app.vault.getAbstractFileByPath(markerPath)) {
				try { await plugin.app.vault.create(markerPath, '{"used":true}'); } catch { /* already exists */ }
			}
		}
	};

	// Ribbon icon — persistent dice in left sidebar
	const ribbonEl = plugin.addRibbonIcon("dice", "Random note", () => {
		ribbonEl.addClass("nexus-dice-spin");
		setTimeout(() => ribbonEl.removeClass("nexus-dice-spin"), 300);
		openRandom();
	});

	// Also available as a command for hotkey binding
	plugin.addCommand({
		id: RANDOM_NOTE_COMMAND_ID,
		name: "Open random note",
		callback: openRandom,
	});
}
