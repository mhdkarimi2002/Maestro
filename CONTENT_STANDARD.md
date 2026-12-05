# Academy content standard

The [curriculum JSON](infrastructure-curriculum.json) supplies module IDs, order, prerequisites and exact objective labels. The [roadmap](infrastructure-engineering-roadmap.md) supplies teaching scope and practical and mastery targets. The [authoring guide](content/AUTHORING.md) describes the author handoff and supported lesson components.

## Import files

| Path | What to provide |
| --- | --- |
| `content/chapters/<MODULE_ID>-01/theory.md` | CommonMark prose with level-two section headings. Copy the Markdown-compatible [prose template](templates/example-lesson.mdx) to this path. |
| `content/chapters/<MODULE_ID>-01/lesson.json` | Metadata, objectives, components, lab, incident, rubric, questions and sources. Use the [JSON template](templates/example-lesson.json) and [lesson schema](schemas/lesson.schema.json). |
| `content/validators.json` | Optional observable-state contracts as array entries. See the `observationContract` definition in the [lab schema](schemas/lab.schema.json). |
| `fixtures/<filename>` | Any reviewed lab assets referenced in the chapter or observation contract. |

The prose template uses Markdown syntax with an `.mdx` suffix for distribution. The loader imports `theory.md` and expects a top-level Markdown fence with info string `component` for each placed interactive block. Use the component ID as the only line inside that fence. The [exercise schema](schemas/exercise.schema.json) defines the shapes of question and workshop entries in `lesson.json`. When authors deliver separate exercises, flashcards, hints and solutions, merge them by stable ID according to the handoff table before committing them to the chapter.

## Review criteria

- Explain the mechanism from first principles, trace a worked example, and connect observations to what each layer can prove.
- Include a prediction, a failure case with competing explanations, an isolated guided lab with cleanup, an independent task, and a rubric for transfer.
- Include at least five recall questions, three prediction or interpretation questions, one design prompt and one practical prompt. Keep IDs stable for learner records. Use supported workshop formats for additional activities.
- Cite official source sections and record the date checked. Mark lab execution as `not-run`, `partial`, or `tested` according to actual evidence. Explain partial verification in `verificationNote`.
- Use `status: "draft"` and `moduleComplete: false` for a new submission. Editorial acceptance and module validation have separate requirements.

## Validate a change

```sh
npm ci
npm run check:content -- --write
npm test
```

The validator checks JSON schemas and the lesson templates, loads the chapters through the platform parser, checks curriculum and component references, and regenerates the coverage manifest with `--write`. Without that flag it checks whether the committed manifest is current. Lab execution and editorial quality need separate review.

## Scheduled authoring

Use this runbook for the existing three-hour scheduled authoring task. Resume pending validation, coverage repair or reporting before authoring another chapter.

1. **Author one chapter.** Use the GitHub integration to read `academy/content`, the curriculum and the templates. Choose the next module in curriculum order and prepare its chapter and supporting files.
2. **Commit the draft.** Commit to `academy/content` with `status: "draft"` and `moduleComplete: false`. Record the commit SHA. Open or update a draft pull request targeting `main` when the integration supports it.
3. **Run GitHub Actions.** The push triggers **Content Validation**. Find the push run for the recorded commit and wait for its result. If it is still running when the task ends, resume from that run on the next scheduled execution.
4. **Retrieve generated coverage.** If the run reports coverage drift, download `coverage-update` from that run and use its generated `content/coverage.json`. Check that the run belongs to the current branch head before applying it. A run with current coverage skips the artifact.
5. **Commit any coverage update.** Commit the generated manifest to `academy/content` if it differs from the tracked file. Record the new commit SHA and follow its new CI run. Resolve schema, unit or Chromium failures on the same branch before advancing.
6. **Verify success.** Confirm **Validate content** succeeded for the latest branch commit and that the branch head still matches it. If a draft pull request is available, check its CI result too. If the integration cannot read a required run or artifact, report the blocker and resume this chapter on the next run.
7. **Email and advance.** Email the configured recipient the module ID, commit and CI links, draft PR link if available, and validation status. After successful validation and reporting, select the next module for the next scheduled run. Leave merges to the human reviewer.

To enforce the gate, configure an active GitHub branch ruleset for `main` that requires pull requests and the **Validate content** status check from GitHub Actions. Keep the workflow on `main` so it can also run on demand.
