import {Plugin, WorkspaceLeaf} from "obsidian";
import {DEFAULT_SETTINGS, NexusCoreSettingTab} from "./settings";
import type {NexusCoreSettings} from "./settings";
import {INBOX_VIEW_TYPE, CAPTURE_COMMAND_ID} from "./constants";
import {ensureFolderExists} from "./utils";
import {CaptureModal} from "./capture";
import {InboxView} from "./inbox";
import {registerBlackboxToggle} from "./blackbox";
import {registerRandomNote} from "./random-note";

export default class NexusCorePlugin extends Plugin {
	settings: NexusCoreSettings;

	async onload() {
		await this.loadSettings();

		// Ensure vault folder structure exists
		await this.ensureFolders();

		// Capture command — global hotkey
		this.addCommand({
			id: CAPTURE_COMMAND_ID,
			name: "Capture a thought",
			callback: () => new CaptureModal(this.app, this).open(),
		});

		// Inbox sidebar view
		this.registerView(INBOX_VIEW_TYPE, (leaf) => new InboxView(leaf, this));
		this.addRibbonIcon("inbox", "Open inbox", () => void this.activateInboxView());

		// Black box toggle + privacy banner
		registerBlackboxToggle(this);

		// Random past note button
		registerRandomNote(this);

		// Settings tab
		this.addSettingTab(new NexusCoreSettingTab(this.app, this));
	}

	onunload() {
		// All cleanup handled by Obsidian's register* helpers
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData() as Partial<NexusCoreSettings>);
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	private async ensureFolders() {
		await ensureFolderExists(this.app, this.settings.inboxFolder);
		await ensureFolderExists(this.app, this.settings.sourcesFolder);
		await ensureFolderExists(this.app, this.settings.conceptsFolder);
		await ensureFolderExists(this.app, "Private");
		await ensureFolderExists(this.app, "_nexus");
	}

	private async activateInboxView() {
		const existing = this.app.workspace.getLeavesOfType(INBOX_VIEW_TYPE);
		if (existing.length > 0) {
			const leaf = existing[0] as WorkspaceLeaf;
			this.app.workspace.revealLeaf(leaf);
			return;
		}
		const leaf = this.app.workspace.getRightLeaf(false);
		if (leaf) {
			await leaf.setViewState({type: INBOX_VIEW_TYPE, active: true});
			this.app.workspace.revealLeaf(leaf);
		}
	}
}
