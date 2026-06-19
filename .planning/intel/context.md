# Context (DOC)

Running notes from DOC-typed sources, appended verbatim-in-intent with attribution.
One DOC in the ingest set: `flow/flow.md`.

IMPORTANT: flow.md describes a product UX (character-centric, story-prompt,
streaming authoring) that materially diverges from the implemented SPECs
(template-centric, book customization, batch generation with polling). DOC is the
lowest-precedence source, so the SPECs are authoritative for what is built. The flow
content is retained here as product-direction context / aspirational UX. See
INGEST-CONFLICTS.md (auto-resolved, with magnitude note).

---

## Topic: post-auth landing
- source: /Users/novator/Desktop/storycraft/flow/flow.md
- Welcome screen "Welcome to Your Magical Storytelling Journey!"; primary CTA
  "Create Your First Character". Social proof: "Join over 80,000 families...",
  "4.8/5 rating". CTA leads to character creation.

## Topic: character creation
- source: /Users/novator/Desktop/storycraft/flow/flow.md
- Character Details: Name (input), Personality (textarea), Catchphrase (input).
- Character Appearance: choice of 4 styles, Appearance Description.
- "Create character" -> generation -> save -> characters page (created character +
  "Add another"); bottom CTA "Create story".
- NOTE: SPECs have no Character entity; they model Child (profile) and Template/Book.
  This is a divergent authoring model.

## Topic: story creation (/create)
- source: /Users/novator/Desktop/storycraft/flow/flow.md
- "Create a new story" — large idea field; @-mention characters; "Make it super"
  (improve prompt) and "Generate story" buttons; free-stories-remaining limit
  indicator ("Subscribe...").
- More options: Language, Story type (e.g. Bedtime Story), Reader age (e.g. 4-6),
  Writing style (e.g. Imaginative), Story length slider (e.g. 10 paragraphs ~500 words).
- After generation -> /streamingStory?s=<id>.
- NOTE: SPEC generation is template-driven (POST /books from a Template), not a
  free-form story-idea prompt with @-mentions.

## Topic: story streaming (/streamingStory)
- source: /Users/novator/Desktop/storycraft/flow/flow.md
- Left sidebar: Create (Stories, Characters), Discover (Browse, Top picks),
  My profile (Library, Adventures), "Upgrade to PRO", user profile.
- Center: story text streamed paragraph-by-paragraph; illustration placeholders with
  progress ("Illustrating ~21.0s") replaced by finished images.
- NOTE: SPEC implements polling of a BullMQ job (GET /books/jobs/:jobId every 3s with
  a progress bar), not token/paragraph streaming.

## Topic: story finale & new-character discovery
- source: /Users/novator/Desktop/storycraft/flow/flow.md
- "New characters discovered!" — cards for new characters appearing in the text
  (name, description, "Add to world").
- Congratulation message; actions: Edit story (AI editor), Write another story,
  Share story, Delete story.
- Reactions: Like, Dislike, Share, Bookmark, Print, Report. Author byline + publish date.
- NOTE: none of these features (character discovery, AI editing, reactions, sharing)
  appear in the current SPECs.

count: 5 topics (1 source DOC)
