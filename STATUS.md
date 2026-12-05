# Infrastructure Engineering Academy status

Updated 2026-12-05.

## Active content

The active library contains zero authored lessons, stage practicals, lab fixtures, exercises or validation contracts. All 106 curriculum modules remain planned. The catalogue retains its 10 stages, 281 prerequisites and 22 cross-layer mappings. The [coverage manifest](content/coverage.json) records the current state.

Authored content was moved to a sibling archive outside the active project. That archive includes the prior TCP reference chapter and historical validation notes. New content enters through the [authoring workflow](content/AUTHORING.md).

## Platform

The local Markdown/JSON loader, textbook components, simulation engines, practical validation, assessments, spaced repetition, journal, notes and progress storage remain available. Chapter-linked simulators and exercises appear when the associated content is imported. The Academy remains AI-free at runtime.

Notes and bookmarks still use curriculum IDs. If earlier study records refer to removed content, Notes & Portfolio can export the previous record.

## Verification

Run `npm test` to validate the empty catalogue, module graph, chapter import and platform engines. Run `npm run test:browser` to check empty-library navigation and accessibility, notes and preservation of previous content-linked study records.
