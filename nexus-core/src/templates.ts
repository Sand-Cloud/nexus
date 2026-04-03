import { generateSlug } from "./utils";

function todayISO(): string {
	return new Date().toISOString().slice(0, 10);
}

export function generateSourceTemplate(title: string, captureText?: string, slug?: string): string {
	const body = captureText ? `\n${captureText}\n` : "";
	const s = slug ?? generateSlug(title);
	return `---
type: source
title: "${title}"
slug: "${s}"
aliases: ["${s}"]
author: ""
date_started: ${todayISO()}
date_finished: ""
tags: []
---

## Key Arguments

-
-
-

## Personal Reaction
${body}

## Raw Highlights

`;
}

export function generateConceptTemplate(name: string, captureText?: string, slug?: string): string {
	const body = captureText ? `\n${captureText}\n` : "";
	const s = slug ?? generateSlug(name);
	return `---
type: concept
concept: "${name}"
slug: "${s}"
aliases: ["${s}"]
definition: ""
connected_sources: []
open_questions: []
---

## Definition
${body}

## Connected Sources



## Open Questions

- What would change your mind about this?
`;
}

export function generateNoteTemplate(title: string, captureText?: string, slug?: string): string {
	const body = captureText ? `\n${captureText}\n` : "";
	const s = slug ?? generateSlug(title);
	return `---
type: note
title: "${title}"
slug: "${s}"
aliases: ["${s}"]
created: ${todayISO()}
---
${body}`;
}
