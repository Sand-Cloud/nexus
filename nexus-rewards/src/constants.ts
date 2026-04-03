// Privacy contract — independent enforcement layer.
// Every filesystem operation must check against PRIVATE_FOLDER before executing.
// This mirrors nexus-core's constant exactly for consistent behavior.
export const PRIVATE_FOLDER = "Private";

export const NEXUS_FOLDER = "_nexus";
export const POINTS_PATH = `${NEXUS_FOLDER}/points.json`;
export const HABITS_FOLDER = `${NEXUS_FOLDER}/habits`;
export const READING_FOLDER = `${HABITS_FOLDER}/reading`;

export const INBOX_FOLDER = "Inbox";
export const SOURCES_FOLDER = "Sources";
export const CONCEPTS_FOLDER = "Concepts";

export const REWARDS_VIEW_TYPE = "nexus-rewards-view";
export const CMD_OPEN_REWARDS = "nexus-rewards-open";

export const POINTS_PER_LEVEL = 50;
