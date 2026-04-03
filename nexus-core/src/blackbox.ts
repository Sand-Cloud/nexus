import {Notice, TFile, normalizePath} from "obsidian";
import type NexusCorePlugin from "./main";
import {PRIVATE_FOLDER, BLACKBOX_TOGGLE_COMMAND_ID} from "./constants";
import {isPrivatePath, moveToPrivate, ensureFolderExists} from "./utils";

export function registerBlackboxToggle(plugin: NexusCorePlugin) {
	plugin.addCommand({
		id: BLACKBOX_TOGGLE_COMMAND_ID,
		name: "Toggle private",
		checkCallback: (checking: boolean) => {
			const file = plugin.app.workspace.getActiveFile();
			if (!file) return false;
			if (checking) return true;
			void togglePrivate(plugin, file);
			return true;
		},
	});

	// Privacy banner on private notes
	plugin.registerEvent(
		plugin.app.workspace.on("file-open", (file: TFile | null) => {
			removeBanner();
			if (!file) return;
			if (!isPrivatePath(file.path)) return;
			injectBanner();
		})
	);
}

async function togglePrivate(plugin: NexusCorePlugin, file: TFile) {
	if (isPrivatePath(file.path)) {
		// Move OUT of Private — back to vault root
		const newPath = normalizePath(file.name);
		try {
			await plugin.app.vault.rename(file, newPath);
			new Notice("Moved out of Private");
		} catch (err) {
			new Notice(`Move failed: ${String(err)}`);
		}
	} else {
		// Move INTO Private
		try {
			await ensureFolderExists(plugin.app, PRIVATE_FOLDER);
			await moveToPrivate(plugin.app, file);
			new Notice("Moved to Private");
		} catch (err) {
			new Notice(`Move failed: ${String(err)}`);
		}
	}
}

const BANNER_ID = "nexus-private-banner";

function injectBanner() {
	removeBanner();
	const container = document.querySelector(".workspace-leaf.mod-active .view-header");
	if (!container) return;
	const banner = document.createElement("div");
	banner.id = BANNER_ID;
	banner.className = "nexus-private-banner";
	banner.innerHTML = `<span class="nexus-private-banner-icon">\u{1F512}</span> This note is private. Nexus cannot read it.`;
	container.after(banner);
}

function removeBanner() {
	document.getElementById(BANNER_ID)?.remove();
}
