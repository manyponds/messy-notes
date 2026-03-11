# Messy Notes Context

This folder is a focused prototype for the Canvas "Mess -> Organize" notes app.

This file is intended to be a living summary. If `messy-notes` changes materially, update this file together with `planning/messy-notes_context.yaml`.

## What Matters Right Now

- Work is currently focused on UI/UX and state correctness.
- AI behavior is intentionally deferred for now.
- The goal is to keep the app aligned with the agreed plan without reloading the full Q&A chain every time.

## Current UX Rules

- The app is a three-pane layout:
  - sidebar
  - list pane
  - detail pane
- Sidebar primary views are:
  - `Messy Notes`
  - `All`
  - `Unorganized`
  - `Today's Focus`
- `Messy Notes` shows only unassigned notes.
- Notes with a `folderId` belong to that folder and should appear there.
- Folder views can contain both notes and organized items.
- The list UI for Projects, Areas, Resources, Unorganized, and All Todos should match.
- A todo is the same shared list row with a checkbox.
- Clicking an organized item should open the item detail pane, not the note editor.
- Clicking back to a source note should jump to a visible note context and highlight the relevant snippet.

## Current Data Model

- `notes`
  - raw source notes
  - can be unassigned or moved into a folder
- `aiFolders`
  - PARA folders: project, area, resource, archive
- `organizedItems`
  - extracted or directly created items
  - can be `todo` or `note`
  - can link to one or more notes

## Important File Map

- `src/App.jsx`
  - app shell, routing, layout, shortcuts
- `src/components/`
  - sidebar, editor, list views, item detail, settings, command palette, shared UI
- `src/hooks/`
  - app bootstrap hooks like theme + first-run setup
- `src/lib/`
  - view/data helper utilities
- `src/styles/`
  - split CSS by area instead of one monolithic stylesheet
- `src/store.js`
  - Zustand state, persistence, view/navigation state
- `src/index.css`
  - CSS import entrypoint
- `src/ai.js`
  - AI scheduling/integration layer

## Current Known Good State

- Sidebar and main views align with the current plan direction.
- Folder contents support both notes and organized items.
- Shared list-row UI is in place for major organized views.
- `App.jsx` and styling are split into smaller modules.
- Lint and build pass.

## Deferred / Not The Focus

- better AI extraction quality
- smarter linking and correction flows
- more advanced Today Focus ranking
- further UI decomposition if `list-views.jsx` or `editor-pane.jsx` grows too large again

## When To Read Full Planning Docs

Only read the full planning docs when changing product behavior or information architecture:

- `planning/plan.md`
- `planning/plan_Q&A_round10.md`
- `planning/plan_Q&A_round11.md`
- `planning/plan_Q&A_round12.md`
- `planning/plan_Q&A_round13.md`
