import { ItemView, WorkspaceLeaf } from "obsidian";
import { REWARDS_VIEW_TYPE, POINTS_PATH } from "./constants";
import { PointsLedger, LevelInfo, ProgressBarData, NexusRewardsSettings } from "./types";
import { PointsCache } from "./points-reader";
import { computeLevel } from "./levels";
import { calculateProgressBars, countTotalReadingSessions } from "./progress";
import { getMilestoneDisplay, AchievedMilestone } from "./milestones";

export class RewardsSidebarView extends ItemView {
	private pointsCache: PointsCache;
	private settings: NexusRewardsSettings;
	private getSettings: () => NexusRewardsSettings;

	constructor(
		leaf: WorkspaceLeaf,
		pointsCache: PointsCache,
		getSettings: () => NexusRewardsSettings,
	) {
		super(leaf);
		this.pointsCache = pointsCache;
		this.getSettings = getSettings;
		this.settings = getSettings();
	}

	getViewType(): string {
		return REWARDS_VIEW_TYPE;
	}

	getDisplayText(): string {
		return "Rewards";
	}

	getIcon(): string {
		return "trophy";
	}

	async onOpen(): Promise<void> {
		this.addAction("x", "Close", () => this.leaf.detach());

		this.registerEvent(
			this.app.vault.on("modify", (file) => {
				if (file.path === POINTS_PATH) {
					this.pointsCache.invalidate();
					void this.refresh();
				}
			}),
		);
		await this.refresh();
	}

	async onClose(): Promise<void> {
		this.contentEl.empty();
	}

	async refresh(): Promise<void> {
		this.settings = this.getSettings();
		const ledger = await this.pointsCache.getLedgerOrDefault(this.app);
		const levelInfo = computeLevel(ledger.totalPoints, this.settings.showLevelTitles);
		const progressBars = calculateProgressBars(ledger, levelInfo, this.app);
		const milestones = await getMilestoneDisplay(ledger, this.settings, this.app);
		const totalSessions = countTotalReadingSessions(this.app);

		this.contentEl.empty();
		this.contentEl.addClass("nexus-rewards-view");

		this.renderLevel(levelInfo, ledger);
		this.renderStats(ledger, totalSessions);
		this.renderProgressBars(progressBars);
		this.renderMilestones(milestones.achieved, milestones.upcoming);
	}

	private renderLevel(level: LevelInfo, ledger: PointsLedger): void {
		// Empty state
		if (ledger.totalPoints === 0 && ledger.isFirstPoints) {
			const empty = this.contentEl.createDiv({ cls: "nexus-rewards-empty" });
			empty.createEl("p", { text: "Log a reading session or habit to start earning points." });
			return;
		}

		const section = this.contentEl.createDiv({ cls: "nexus-rewards-level" });

		const levelNum = section.createDiv({ cls: "nexus-level-number" });
		levelNum.textContent = String(level.level);

		const title = section.createDiv({ cls: "nexus-level-title" });
		title.textContent = level.title;

		// Level progress bar
		const barWrap = section.createDiv({ cls: "nexus-progress-bar-wrap" });
		const bar = barWrap.createDiv({ cls: "nexus-progress-bar" });
		const fill = bar.createDiv({ cls: "nexus-progress-fill" });
		fill.style.width = `${level.progressPercent}%`;
		const label = barWrap.createDiv({ cls: "nexus-progress-label" });
		label.textContent = `${level.pointsIntoLevel} / ${level.pointsNeeded} pts to next level`;
	}

	private renderStats(ledger: PointsLedger, totalSessions: number): void {
		const section = this.contentEl.createDiv({ cls: "nexus-rewards-stats" });

		const stats: [string, string][] = [
			["Total Points", String(ledger.totalPoints)],
			["Current Streak", `${ledger.streak.currentDays} days`],
			["Reading Sessions", String(totalSessions)],
		];

		for (const [label, value] of stats) {
			const row = section.createDiv({ cls: "nexus-stat-row" });
			row.createSpan({ cls: "nexus-stat-label", text: label });
			row.createSpan({ cls: "nexus-stat-value", text: value });
		}
	}

	private renderProgressBars(bars: ProgressBarData[]): void {
		const section = this.contentEl.createDiv({ cls: "nexus-rewards-progress" });
		section.createEl("h6", { text: "Weekly Progress", cls: "nexus-section-header" });

		// Skip the level bar (index 0) — it's already in the level section
		for (const bar of bars.slice(1)) {
			const wrap = section.createDiv({ cls: "nexus-progress-bar-wrap" });

			const header = wrap.createDiv({ cls: "nexus-progress-header" });
			header.createSpan({ text: bar.label });
			header.createSpan({ text: `${bar.current}/${bar.max} ${bar.unit}`, cls: "nexus-text-muted" });

			const barEl = wrap.createDiv({ cls: "nexus-progress-bar" });
			const fill = barEl.createDiv({ cls: "nexus-progress-fill" });
			fill.style.width = `${bar.percent}%`;
		}
	}

	private renderMilestones(
		achieved: AchievedMilestone[],
		upcoming: { id: string; emoji: string; showProgress: boolean; current?: number; target?: number }[],
	): void {
		const section = this.contentEl.createDiv({ cls: "nexus-rewards-milestones" });
		section.createEl("h6", { text: "Milestones", cls: "nexus-section-header" });

		if (achieved.length === 0 && upcoming.length === 0) return;

		// Achieved
		for (const m of achieved) {
			const row = section.createDiv({ cls: "nexus-milestone achieved" });
			row.createSpan({ cls: "nexus-milestone-emoji", text: m.emoji });
			const info = row.createDiv({ cls: "nexus-milestone-info" });
			info.createSpan({ cls: "nexus-milestone-title", text: m.title });
			info.createSpan({ cls: "nexus-milestone-desc", text: m.description });
		}

		// Divider between achieved and upcoming
		if (achieved.length > 0 && upcoming.length > 0) {
			section.createDiv({ cls: "nexus-milestone-divider" });
		}

		// Upcoming
		for (const m of upcoming) {
			const row = section.createDiv({ cls: "nexus-milestone locked" });
			row.createSpan({ cls: "nexus-milestone-emoji", text: "🔒" });
			const info = row.createDiv({ cls: "nexus-milestone-info" });
			if (m.showProgress && m.current != null && m.target != null) {
				info.createSpan({ cls: "nexus-milestone-title", text: "???" });
				info.createSpan({ cls: "nexus-milestone-desc", text: `${m.current} / ${m.target}` });
				const barEl = info.createDiv({ cls: "nexus-milestone-progress" });
				const fill = barEl.createDiv({ cls: "nexus-milestone-progress-fill" });
				fill.style.width = `${Math.min((m.current / m.target) * 100, 100)}%`;
			} else {
				info.createSpan({ cls: "nexus-milestone-title", text: "???" });
				info.createSpan({ cls: "nexus-milestone-desc", text: "Hidden" });
			}
		}
	}
}
