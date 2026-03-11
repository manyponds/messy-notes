# Messy Notes Agent Instructions

These instructions apply only inside `messy-notes/`.

## Read First

Before making changes, read these in order:

1. `planning/messy-notes_context.yaml`
2. `messy-notes/CONTEXT.md`

Read the full planning docs only if the task changes product rules or the summary is not enough:

- `planning/plan.md`
- relevant `planning/plan_Q&A_round*.md`

## Living Docs Rule

The files below are living context, not static docs:

- `planning/messy-notes_context.yaml`
- `messy-notes/CONTEXT.md`
- `messy-notes/README.md`

If you materially change product behavior, information architecture, key UX rules, file structure, or current priorities inside `messy-notes/`, update the relevant context docs in the same task.

Keep updates concise and factual:

- update only what changed
- do not duplicate the full planning docs
- do not rewrite history or add speculative future ideas as if they are decided
- keep AI-deferred notes accurate when priorities change

## Current Priority

- Prioritize UI/UX and backend/state consistency.
- Treat AI improvements as deferred unless the user explicitly asks for AI work.

## Current Product Rules

- `Messy Notes` means unassigned notes only.
- Folder views can contain both notes and organized items.
- The right pane shows the note editor for notes and the item detail pane for organized items.
- Projects, Areas, Resources, Unorganized, and All Todos should share the same list-row UI.
- A todo should look like the shared row plus a checkbox, not a separate legacy component.
- Source-note navigation should jump to the note in a visible note context and highlight the related snippet.

## Architecture

- Core files and folders:
  - `src/App.jsx`
  - `src/components/`
  - `src/hooks/`
  - `src/lib/`
  - `src/styles/`
  - `src/store.js`
  - `src/ai.js`
- Keep logic close to the existing module boundaries unless the user explicitly asks for another refactor.
- Reuse existing helpers and UI patterns before adding new ones.
- Do not reintroduce old todo row components or duplicate list styles.

## Validation

When code changes are made, run:

- `npm run lint`
- `npm run build`
