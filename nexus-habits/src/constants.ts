// Privacy contract — independent enforcement layer.
// Every filesystem operation must check against PRIVATE_FOLDER before executing.
// This mirrors nexus-core's constant exactly for consistent behavior.
export const PRIVATE_FOLDER = "Private";

export const SOURCES_FOLDER = "Sources";
export const NEXUS_FOLDER = "_nexus";
export const HABITS_FOLDER = `${NEXUS_FOLDER}/habits`;
export const READING_FOLDER = `${HABITS_FOLDER}/reading`;
export const POINTS_PATH = `${NEXUS_FOLDER}/points.json`;

export const CMD_LOG_READING = "nexus-habits-log-reading";
export const CMD_LOG_HABIT = "nexus-habits-log-habit";
export const CMD_CREATE_HABIT = "nexus-habits-create-habit";
