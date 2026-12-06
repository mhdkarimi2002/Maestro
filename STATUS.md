# Infrastructure Engineering Academy status

Updated 2026-12-06.

## Active content

F01-01 is submitted as a draft (nine introduced objectives); 105 modules remain unauthored. No validated modules or guest-tested labs. One observation contract, three fixtures and concept-tagged exercises accompany this draft. Initial CI passed schema, unit and browser checks; generated coverage drift is being reconciled. The catalogue retains its 10 stages, 281 prerequisites and 22 cross-layer mappings. The [coverage manifest](content/coverage.json) records the current state.

Authored content was moved to a sibling archive outside the active project. That archive includes the prior TCP reference chapter and historical validation notes. New content enters through the [authoring workflow](content/AUTHORING.md).

## Platform

The local Markdown/JSON loader, textbook components, simulation engines, practical validation, assessments, spaced repetition, journal, notes and progress storage remain available. Chapter-linked simulators and exercises appear when the associated content is imported. The Academy remains AI-free at runtime.

Notes and bookmarks still use curriculum IDs. If earlier study records refer to removed content, Notes & Portfolio can export the previous record.

## Verification

Use GitHub Actions Content Validation for schema, coverage regeneration, unit and Chromium browser tests; review the exact commit CI result before advancing. Local development checks are optional before a draft commit.


### F01-01 authoring evidence

- 2026-12-06: textbook draft, native component metadata and synthetic offline C/Python fixtures; upstream documentation references checked through official source search/index. Hand calculations are expected evidence, not recorded guest observations.
- Guest lab not run. Pinned Ubuntu 24.04.1 amd64 baseline proposed; ISO checksum, installed tool versions, actual output, architecture and cleanup remain to be observed.
- Initial commit: GitHub CI not yet run; renderer/keyboard/narrow review pending CI and human review. Coverage artifact reconciliation required if generated coverage differs. No publication or merge.
- Synthetic validator example and negative fixture supplied; negative fixture changes wrong_length to 42 and is expected to fail that criterion. No claim of external guest execution; verify invalid header rejection independently.

- 2026-12-06: push run 47612764537 passed schema/regeneration, unit and Chromium checks; final coverage diff failed. Retrieved coverage-update artifact 15971798778 and reconciled its generated diff. Browser log describes empty-library routes and accessibility; chapter-specific rendered, keyboard and narrow-layout review remains unverified. Follow-up CI pending.
