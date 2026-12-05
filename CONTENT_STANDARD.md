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
