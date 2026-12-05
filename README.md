# Infrastructure Engineering Academy

A local study workspace for learning infrastructure from hardware and Linux through container runtimes and Kubernetes. The catalogue follows the two root specifications. Authored lessons and module readiness are shown separately in the app.

## Run locally

Use Node.js 22 or newer.

```sh
npm ci
npm start
```

Open [the local workspace](http://127.0.0.1:4173). The local server compiles authored Markdown at startup. The site runs without a frontend build, Docker or Kubernetes. To choose another port, run `ACADEMY_PORT=4180 npm start`. Browser storage is tied to the host and port. Use **Notes & portfolio** to export or restore a JSON backup and to export Markdown.

The curriculum starts at F01 and preserves all 106 modules and their prerequisites. The active library starts with zero authored lessons. Simulator exercises and incident cases appear as chapters are imported. See the [authoring guide](content/AUTHORING.md) for the handoff and import formats.

## Verify the app

```sh
npm ci
npm test
npm run test:browser
```

`npm test` checks source alignment, the generated manifest, chapter imports, assessment logic and simulator examples. The browser test uses Chromium. It uses `/usr/bin/chromium` when available. Set `ACADEMY_CHROMIUM` to select an alternate executable or run `npx playwright install chromium` to use Playwright’s browser.

## Architecture

- The companion JSON supplies the ordered catalogue and cross-layer mapping. `tools/coverage.mjs` checks the Markdown catalogue against it and generates the [coverage manifest](content/coverage.json).
- Authored chapters live in `content/chapters/` as Markdown prose and versioned JSON. The local loader discovers folders, validates references and compiles Markdown with raw HTML disabled. Browser components, progress logic, validators and simulation engines live in the platform. Stable hash routes support chapter sections and direct links.
- A versioned browser record holds notes, bookmarks, lab evidence, attempts, reviews, assessment and overrides. Import validates known module and question IDs, sanitizes common secret patterns and recalculates mastery. Export and deletion are in the portfolio workspace.
- Practice models operate on in-memory values. Manual lab fixtures are downloads for a disposable VM. The web server only serves allowlisted files using GET and HEAD.

See [STATUS.md](STATUS.md) for milestones and test evidence. See the [content standard](CONTENT_STANDARD.md) and [authoring guide](content/AUTHORING.md) to add lessons.

## AI-free study tools

Open **Study** in an authored lesson for the concept map, seeded exercises and practice workflow. **Study Planner** fits prerequisite work, weak concepts, due reviews and practical work to a time budget. **Engineering Journal** records sanitized work notes, incidents and recall questions with concept tags. Use **Skill Evidence** on a lesson’s Mastery tab to inspect the source of each assessment.

All study features run locally. See the [grading, review and lab boundary](PEDAGOGY.md) and [coverage and validation status](STATUS.md).
