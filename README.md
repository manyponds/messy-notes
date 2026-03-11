# Messy Notes

Prototype for the Canvas "Mess -> Organize" notes app.

## Read First

If you are working on this folder, start here instead of loading the full planning stack:

1. `planning/messy-notes_context.yaml`
2. `messy-notes/AGENTS.md`
3. `messy-notes/CONTEXT.md`

These are living docs and should be updated when `messy-notes` behavior or structure changes materially.

Read the full planning docs only when product behavior is changing:

- `planning/plan.md`
- relevant `planning/plan_Q&A_round*.md`

## Current Scope

- Focus is on UI/UX and backend/state correctness.
- AI improvements are deferred unless explicitly requested.
- The app currently uses a three-pane layout:
  - sidebar
  - list pane
  - detail pane

## Main Files

- `src/App.jsx` - app shell, routing, shortcuts
- `src/components/` - sidebar, panes, shared UI, settings, command palette
- `src/hooks/` - app bootstrap hooks
- `src/lib/` - shared helpers
- `src/styles/` - split CSS by area
- `src/store.js` - Zustand state and persistence
- `src/index.css` - CSS import entrypoint
- `src/ai.js` - AI integration layer

## Commands

- `npm install`
- `npm run dev`
- `npm run lint`
- `npm run build`
