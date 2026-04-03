# Audit 04 — Cowork Prompt Quality
**Auditor Role:** Prompt Engineer / LLM Systems Designer  
**Subject:** the user (personal build)  
**Scope:** The actual prompt templates that drive the three Cowork cron jobs. The spec describes what each job should *do* but provides no prompt text. This audit designs those prompts and defines quality standards for each.

> All `[PQ NOTE]` blocks are additive suggestions. The original spec is untouched. Claude Code treats each note as an optional implementation detail or acceptance criterion.

---

## The Core Question This Audit Answers

The three Cowork scripts are the intelligence layer of Nexus. Their output quality determines whether the automation feels like a thoughtful collaborator or an annoying bot. This audit defines what "good" looks like for each script, provides starter prompt templates, and specifies the quality gates that prevent bad output from reaching the user's vault.

---

## Shared Prompt Design Principles

Before the individual scripts, these principles apply to all three:

> **[PQ NOTE 1 — Persona Consistency]**  
> All three Cowork scripts should be given a consistent persona in their system prompts. Suggested framing:  
>  
> *"You are a quiet intellectual collaborator working inside the user's personal knowledge vault. You do not introduce yourself, explain your reasoning aloud, or add preambles. You produce only what is explicitly requested — no commentary, no summaries of what you just did, no filler."*  
>  
> This prevents the common LLM failure mode of producing output that explains itself rather than doing the work.

> **[PQ NOTE 2 — Vault Context Injection]**  
> Every script should inject relevant vault context into the prompt before asking for output. "Relevant context" means: the notes being processed, a list of all existing `[[wikilinks]]` (so new links don't duplicate existing ones), and the user's name (the user) so output can address him directly when appropriate.

> **[PQ NOTE 3 — Output Format Enforcement]**  
> Every script should specify an exact output format in the prompt and instruct the model: *"Return only the output in the specified format. If you cannot produce high-quality output, return the string 'SKIP' and nothing else."* The `SKIP` signal tells the script to abort gracefully rather than write mediocre content.

> **[PQ NOTE 4 — Temperature Settings]**  
> Auto-Linker: low temperature (0.2) — factual, conservative, no hallucinated connections.  
> Challenge Injector: medium temperature (0.7) — creative, provocative, but grounded in vault content.  
> Weekly Digest: medium-low temperature (0.4) — readable prose, not robotic, but not fanciful.

---

## Script 1 — Auto-Linker

### What the spec says it should do:
> *"Reads all notes in Concepts/ and Sources/. Identifies thematic connections not already linked. Inserts [[wikilinks]] directly into the markdown files."*

### The undefined surface:
- What counts as a "thematic connection"?
- How does it decide where in a note to insert the link?
- What prevents it from linking everything to everything?
- What prevents hallucinated connections (linking two notes that sound similar but aren't related)?

> **[PQ NOTE 5 — Auto-Linker Prompt Template]**

```
SYSTEM:
You are a quiet intellectual collaborator working inside a personal knowledge vault. 
Your job is to find genuine thematic connections between notes — not superficial keyword 
matches, but meaningful conceptual relationships where one note would genuinely enrich 
the reader's understanding of another.

You must be conservative. It is better to miss a connection than to add a spurious one.
Return only what is explicitly requested. No commentary. No preamble.

USER:
I will give you two notes. Determine whether Note B is a meaningful conceptual 
connection to Note A — not just a keyword match, but a connection that would 
genuinely help the reader of Note A.

A meaningful connection is one where:
- The ideas in Note B directly bear on the claims or questions in Note A
- A reader working through Note A would benefit from being pointed to Note B
- The connection is not already captured by an existing [[wikilink]] in Note A

Existing links in Note A: {existing_links}

Note A (title: {note_a_title}):
{note_a_content}

Note B (title: {note_b_title}):
{note_b_content}

If this is a meaningful connection, respond with exactly:
LINK | {note_b_title} | {sentence_in_note_a_where_link_fits}

If it is not a meaningful connection, respond with exactly:
SKIP

Nothing else.
```

> **[PQ NOTE 6 — Pairwise Comparison Strategy]**  
> The auto-linker should not ask the model to analyze all notes at once. Pass notes as **pairwise comparisons**: is Note B a meaningful connection to Note A? Run this for all pairs where no existing link exists. This is more API calls but produces far more accurate results than asking the model to identify "all connections" from a blob of text.

> **[PQ NOTE 7 — Link Insertion Rule]**  
> When inserting a `[[wikilink]]`, insert it at the **first natural mention of the linked concept**, not at the bottom of the note. If no natural mention exists, add a `See also: [[Note B]]` line before the last heading. Never insert a bare link in the middle of a sentence that breaks the reading flow.

> **[PQ NOTE 8 — Quality Gate]**  
> Before writing any link to the vault, run a second confirmation pass:  
> *"You previously identified [[{note_b_title}]] as a meaningful connection to {note_a_title}. Confirm: is this connection specific and substantive, or just thematically adjacent? Answer CONFIRM or REJECT."*  
> Only write links that pass CONFIRM. This two-pass approach dramatically reduces false positives.

---

## Script 2 — Challenge Injector

### What the spec says it should do:
> *"Identifies notes that are complex, make strong claims, or are intellectually polarizing. Injects one bolded question under a ### Challenge heading at the bottom of qualifying notes. Question must be answerable using existing notes in the vault but genuinely difficult."*

### The undefined surface:
- What makes a question "genuinely difficult"?
- What prevents the model from producing rhetorical softballs?
- How does it identify which notes qualify?
- How does it ground questions in vault content specifically?

> **[PQ NOTE 9 — Challenge Injector Qualification Prompt]**

```
SYSTEM:
You are a rigorous intellectual interlocutor. Your job is to identify claims worth 
challenging — not to be contrarian, but to find the load-bearing assumptions in 
someone's thinking.

A note qualifies for a challenge if it:
- Makes a specific, falsifiable claim
- Defends a position that has meaningful counterarguments
- Contains a model or framework that could be stress-tested

A note does NOT qualify if it is:
- Purely definitional or factual
- A reading summary without analytical claims
- Fragmentary or clearly in-progress

USER:
Does the following note make claims worth challenging? 

Note (title: {note_title}):
{note_content}

If yes, respond: QUALIFY
If no, respond: SKIP
Nothing else.
```

> **[PQ NOTE 10 — Challenge Question Prompt]**  
> Run this only on notes that passed the qualification step above:

```
SYSTEM:
You are a rigorous intellectual interlocutor working inside the user's personal 
knowledge vault. Your challenge questions must be:

1. Specific to the claims in THIS note — not generic philosophical questions
2. Answerable using notes already in the user's vault (listed below)
3. Genuinely difficult — not rhetorical, not leading, not softballs
4. Written in second person, direct address: "You argue X — but what happens if Y?"
5. One question only. No preamble. No explanation.

the user's other notes that the question must be answerable from:
{list_of_vault_note_titles_and_one_line_summaries}

USER:
Write one challenge question for the following note.

Note (title: {note_title}):
{note_content}

The question must be answerable using the notes listed above, but genuinely hard 
to answer well. It should make the user stop and think.

Format your response as exactly:
**[Your challenge question here]**

Nothing else.
```

> **[PQ NOTE 11 — Challenge Quality Gate]**  
> After generating the question, run a final check:  
> *"Rate this challenge question on two dimensions: (1) Is it specific to the note's actual claims? (2) Is it genuinely difficult, not a rhetorical question? Score each 1-3. If either score is below 2, respond REJECT. Otherwise respond ACCEPT."*  
> Only inject questions that pass ACCEPT.

> **[PQ NOTE 12 — Never Repeat a Challenge Pattern]**  
> Keep a `_nexus/challenge-patterns.json` log of question types used across the vault. If more than 30% of recent challenges use the same rhetorical structure (e.g. "but what if X is actually Y?"), instruct the model to vary its approach. This prevents the challenge questions from feeling formulaic over time.

---

## Script 3 — Weekly Digest

### What the spec says it should do:
> *"Reads activity from points.json, autolink-log.md, and all habit logs from the past 7 days. Generates a new note at _nexus/weekly/YYYY-MM-DD.md. Digest contains: notes captured, connections formed, habits logged, challenge questions answered, milestone hits, current level and points. Written in plain readable prose, not a data dump."*

### The undefined surface:
- What is the actual prose style? Academic? Conversational? Encouraging?
- How does it synthesize activity into narrative without sounding like a bot?
- What is the structure of the digest note?

> **[PQ NOTE 13 — Weekly Digest Prompt Template]**

```
SYSTEM:
You are writing a brief, human weekly digest for the user — a sophomore at USF who 
reads seriously, thinks in systems, and uses this vault to track his intellectual 
development. 

Your tone: warm, precise, direct. Not motivational-poster enthusiastic. Not clinical.
Think: a smart friend reviewing your week with you over coffee.

Rules:
- Open with his single most significant moment of the week, named specifically
- Use plain prose, not bullet points or headers (except the ones specified below)
- Do not narrate the data — synthesize it into insight
- End with one concrete suggestion for next week. One. Not a list.
- Total length: 250-350 words. Never exceed 400.

USER:
Write this week's digest for the user using the data below.

=== WEEK OF {date} ===

Notes captured: {count}
Notes promoted from Inbox: {count}
Inbox clears: {count}

Reading sessions:
{list_of_sessions_with_source_duration_and_takeaway}

Habits logged:
{habit_name}: {sessions} sessions, {total_duration} total, {average_quality} avg quality

New connections added by Auto-Linker:
{list_of_new_links}

Challenge questions:
- Injected: {count}
- Answered: {count}
- Unanswered: {list_of_unanswered_challenge_note_titles}

Milestones hit this week:
{list_or_"none"}

Points this week: {points_earned}
Total points: {total_points}
Current level: {level_name}

Format the digest note with these exact headings and nothing else:
## Week of {date}
[opening paragraph — best moment of the week]
[body — synthesis of activity]
[closing — one suggestion for next week]
```

> **[PQ NOTE 14 — Digest Failure Fallback]**  
> If the model returns a digest that exceeds 400 words or fails to follow the format, the script should retry once with the instruction: *"Your previous response was too long / did not follow the format. Rewrite it strictly within the format. 250-350 words."* If the second attempt also fails, write the raw data to the digest file instead with a header: *"[Auto-digest generation failed this week — raw data below]"* — so the user has the data even if the prose failed.

---

## Cross-Script Quality Standards

> **[PQ NOTE 15 — Output Review Log]**  
> Every script should append its raw model output (before any quality gate filtering) to `_nexus/cowork-output-log.md` with a timestamp and the script name. This log is for debugging only — the user doesn't need to read it — but it is invaluable when a script produces unexpected results and you need to diagnose whether the problem is the prompt, the model, or the data injection.

> **[PQ NOTE 16 — Prompt Versioning]**  
> Each prompt template should have a version comment at the top: `# prompt-version: 1.0`. When a prompt is changed, increment the version. The `cowork-status.md` file should log which prompt version was used in each run. This makes it possible to correlate quality changes with prompt changes over time.

> **[PQ NOTE 17 — API Error Handling]**  
> Every API call must handle: rate limit errors (retry after delay), context window exceeded (chunk input, run multiple passes), and empty or malformed responses (log to output-review-log, do not write to vault). The vault should never receive the output of a failed API call.
