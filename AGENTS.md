# Working in Maestro

Read [CONTENT_STANDARD.md](CONTENT_STANDARD.md) and the [authoring guide](content/AUTHORING.md) before adding a chapter. Use the root curriculum JSON and roadmap as the authority for module IDs, prerequisites and objectives.

- Author one module at a time in curriculum order unless the task names a module. Put import-ready chapter files under `content/chapters/<MODULE_ID>-01/`.
- Use the files in [templates/](templates/) as scaffolding. Replace all template prose, answers and citation fields before adding a chapter to the library.
- Keep new chapters in draft status for review. Record which technical sources were checked and which lab results were observed. Run labs only in the authorized isolated environment described in the chapter.
- Keep lesson data separate from application code. Use registered components and deterministic simulators. The application remains AI-free at runtime.
- Before committing content, run `npm ci`, `npm run check:content -- --write`, and `npm test`. Review the generated coverage changes along with the chapter and any validator data or lab fixtures.
