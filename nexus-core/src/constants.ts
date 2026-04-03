// Privacy contract — this constant is the single source of truth.
// Every filesystem operation must check against PRIVATE_FOLDER before executing.
export const PRIVATE_FOLDER = "Private";

export const INBOX_FOLDER = "Inbox";
export const SOURCES_FOLDER = "Sources";
export const CONCEPTS_FOLDER = "Concepts";
export const NEXUS_FOLDER = "_nexus";

export const CAPTURE_BUFFER_PATH = `${NEXUS_FOLDER}/capture-buffer.md`;

export const INBOX_VIEW_TYPE = "nexus-inbox-view";

export const CAPTURE_COMMAND_ID = "nexus-capture";
export const RANDOM_NOTE_COMMAND_ID = "nexus-random-note";
export const BLACKBOX_TOGGLE_COMMAND_ID = "nexus-blackbox-toggle";
