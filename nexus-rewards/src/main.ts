import { Plugin, WorkspaceLeaf } from "obsidian";
import { REWARDS_VIEW_TYPE, CMD_OPEN_REWARDS, POINTS_PATH } from "./constants";
import { NexusRewardsSettings, DEFAULT_SETTINGS } from "./types";
import { PointsCache } from "./points-reader";
import { computeLevel, detectLevelUp } from "./levels";
import { checkMilestones } from "./milestones";
import { fireConfetti, showCelebrationBanner, playCelebrationSound } from "./celebrations";
import { RewardsSidebarView } from "./sidebar";
import { NexusRewardsSettingTab } from "./settings";

export default class NexusRewardsPlugin extends Plugin {
	settings: NexusRewardsSettings = DEFAULT_SETTINGS;
	private pointsCache = new PointsCache();
	private milestoneDebounceTimer: ReturnType<typeof setTimeout> | null = null;

	async onload(): Promise<void> {
		await this.loadSettings();

		// Register sidebar view
		this.registerView(REWARDS_VIEW_TYPE, (leaf) =>
			new RewardsSidebarView(leaf, this.pointsCache, () => this.settings),
		);

		// Ribbon icon
		this.addRibbonIcon("trophy", "Nexus Rewards", () => {
			void this.activateView();
		});

		// Command
		this.addCommand({
			id: CMD_OPEN_REWARDS,
			name: "Open rewards sidebar",
			callback: () => void this.activateView(),
		});

		// Listen for points.json changes — the core integration with nexus-habits
		this.registerEvent(
			this.app.vault.on("modify", (file) => {
				if (file.path === POINTS_PATH) {
					void this.onPointsChanged();
				}
			}),
		);

		// Listen for vault structure changes — debounced milestone check
		this.registerEvent(this.app.vault.on("create", () => this.debouncedMilestoneCheck()));
		this.registerEvent(this.app.vault.on("delete", () => this.debouncedMilestoneCheck()));
		this.registerEvent(this.app.vault.on("rename", () => this.debouncedMilestoneCheck()));

		// Settings tab
		this.addSettingTab(new NexusRewardsSettingTab(this.app, this));

		// Deferred initial milestone check
		this.registerInterval(
			window.setTimeout(() => void this.runMilestoneCheck(), 3000),
		);
	}

	private async onPointsChanged(): Promise<void> {
		this.pointsCache.invalidate();
		const ledger = await this.pointsCache.getLedger(this.app);
		if (!ledger) return;

		const oldPoints = this.settings.lastKnownPoints;
		const newPoints = ledger.totalPoints;

		// First-ever points celebration
		if (oldPoints === 0 && newPoints > 0) {
			fireConfetti("first-points");
			showCelebrationBanner(
				"Welcome to Nexus!",
				`+${newPoints} points — you're on the board!`,
				4000,
			);
		}

		// Level-up celebration
		if (detectLevelUp(oldPoints, newPoints)) {
			const newLevel = computeLevel(newPoints, this.settings.showLevelTitles);
			fireConfetti("level-up");
			showCelebrationBanner(
				`Level ${newLevel.level}!`,
				newLevel.title,
				3000,
			);
			if (this.settings.soundEnabled) {
				playCelebrationSound();
			}
		}

		// Goal completion (check latest entry)
		const latest = ledger.entries.at(-1);
		if (latest?.breakdown.goalCompletion) {
			fireConfetti("goal-completion");
		}

		// Update tracked state
		this.settings.lastKnownPoints = newPoints;
		this.settings.lastKnownLevel = computeLevel(newPoints, this.settings.showLevelTitles).level;
		await this.saveSettings();

		// Refresh sidebar
		this.refreshSidebar();

		// Check milestones
		await this.runMilestoneCheck();
	}

	private debouncedMilestoneCheck(): void {
		if (this.milestoneDebounceTimer) clearTimeout(this.milestoneDebounceTimer);
		this.milestoneDebounceTimer = setTimeout(() => void this.runMilestoneCheck(), 5000);
	}

	private async runMilestoneCheck(): Promise<void> {
		const ledger = await this.pointsCache.getLedgerOrDefault(this.app);
		const achieved = await checkMilestones(this.app, ledger, this.settings);

		for (const milestone of achieved) {
			this.settings.firedMilestones[milestone.id] = true;
			fireConfetti("milestone");
			showCelebrationBanner(
				`${milestone.emoji} ${milestone.title}`,
				milestone.description,
				4000,
			);
			if (this.settings.soundEnabled) {
				playCelebrationSound();
			}
		}

		if (achieved.length > 0) {
			await this.saveSettings();
			this.refreshSidebar();
		}
	}

	private refreshSidebar(): void {
		for (const leaf of this.app.workspace.getLeavesOfType(REWARDS_VIEW_TYPE)) {
			const view = leaf.view;
			if (view instanceof RewardsSidebarView) {
				void view.refresh();
			}
		}
	}

	private async activateView(): Promise<void> {
		const existing = this.app.workspace.getLeavesOfType(REWARDS_VIEW_TYPE);
		const first = existing[0];
		if (first) {
			this.app.workspace.revealLeaf(first);
			return;
		}
		const leaf = this.app.workspace.getRightLeaf(false);
		if (!leaf) return;
		await leaf.setViewState({ type: REWARDS_VIEW_TYPE, active: true });
		this.app.workspace.revealLeaf(leaf);
	}

	async loadSettings(): Promise<void> {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData() as Partial<NexusRewardsSettings>);
	}

	async saveSettings(): Promise<void> {
		await this.saveData(this.settings);
	}
}
