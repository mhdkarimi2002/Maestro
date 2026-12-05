# Lesson authoring guide

Use the Markdown roadmap and companion JSON as the catalogue. Keep module IDs, titles, stage order and prerequisite edges intact. Add a stable lesson ID under its module and list the exact syllabus objectives it teaches. Use `introduced` for covered concepts that still lack the full practical and assessment evidence required for module validation.

## Author handoff

Deliver one folder per chapter. Use stable IDs to connect exercises and flashcards to their hints and solutions, and to connect diagrams to their placements in the lesson. Include official source links and record which lab results were observed and which still need verification.

| Author provides | How it maps into the Academy |
| --- | --- |
| `lesson.md` | Becomes `theory.md`. Interactive blocks reference component IDs defined in `lesson.json`. |
| `diagrams/` | Diagram steps, labels and simulation presets map to reusable components. Standalone image files need renderer support. |
| `exercises.json` and `flashcards.json` | Map to `questions` and `workshops`. Recall questions feed spaced repetition. |
| `labs/` | Lab instructions go in `lesson.json`. Reviewed scripts go in `fixtures/` for manual use in an authorized isolated environment. State checks go in `content/validators.json`. |
| `hints.json` and `solutions.md` | Map to exercise hints and reference answers, revealed through the app’s existing controls. |
| `manifest.json` | Supplies the module ID, chapter version and objectives covered. Check any listed prerequisites against the authoritative curriculum. |
| `README.md` | Stays with the handoff as integration and review notes. |

During integration, convert the handoff into the chapter package below. If you have the former TCP reference chapter from the local content archive, use it to check the resulting file structure and component placement.

## Import-ready chapter package

Create `content/chapters/<module-id>-01/` with two files. The loader discovers chapters at server startup in curriculum order. The current content contract uses one major chapter per module. Additional sections and exercises belong in that chapter.

| File | Authoring purpose |
| --- | --- |
| `theory.md` | Technical prose. Start each chapter section with `##` and use `###` and `####` inside it. Standard Markdown works for emphasis, links, lists, tables and code fences. Raw HTML is escaped and image syntax is disabled. |
| `lesson.json` | Identity, version, status and syllabus objectives, diagnostic, simulation scenario values, practical lab, incident, assessment items, rubric, sources and component data. |

Use `schemaVersion: 1` for the data contract. Increment `version` when revising a chapter. Keep chapter, question, exercise and component IDs stable across revisions when they still describe the same item. The assessment stores module and question IDs, so material changes to a question’s meaning should use a new ID. Use `status: "draft"` during independent review. Use `reviewed` after editorial acceptance, and `validated` for coverage backed by the required execution and assessment evidence. Omit the folder when a module has yet to be authored. `moduleComplete` needs the validated state, complete objective coverage and a guest-tested lab.

The active library starts empty. Author F01 first to follow the curriculum order. The former TCP example is available in the local archive as an optional formatting reference.

## Component authoring

Give each component a unique key in `lesson.json` under `components`. Place it in `theory.md` with a top-level fence:

~~~markdown
```component
handshake-flow
```
~~~

| Component types | Fields in addition to `type` and `title` |
| --- | --- |
| `architecture`, `packet-flow`, `state-machine`, `timeline` | `steps` containing objects with `label` and `detail`. |
| `comparison` | `columns` and equally wide `rows`. The first cell of each row serves as its label. |
| `annotated-code`, `terminal` | `code` and ordered `notes`. Commands are presented as text. |
| `misconception` | `claim` and a revealable `explanation`. |
| `simulation` | Registered `model` ID and its named `inputs`. Initial scenarios are data. New simulation mechanics belong in the platform’s deterministic model library. |
| `prediction`, `hints`, `mastery` | `summary`, an existing `exercise` ID and an optional `seed`. Links open the same scored exercise and tracked hint system used elsewhere. |
| `lab` | `summary` and the chapter’s Practice tab. |

Set `conceptPrerequisites` to map a concept slug to prerequisite concept slugs from the same chapter. Module-level prerequisites come from the curriculum. Set `layout: "textbook"` to show the chapter contents. Every section gets a direct link. Define each component once and place it once. Keep the text meaningful when read in sequence without opening any interactive control.

## Teaching sequence

1. Open with prerequisite links and a short diagnostic. Include an evidence-based test-out path. Introduce a concrete production failure and the minimum vocabulary a learner needs to reason about it.
2. Trace the mechanism through observable steps. Label the boundaries, give a worked example and distinguish specification guarantees from implementation choices. Include useful alternatives, failure modes, misconceptions and a later-layer application.
3. Require a prediction before the simulator exposes results. Explain each transition and the model’s omissions. Provide an accessible event table or equivalent text. Unit test representative states and invalid inputs.
4. Provide a pinned disposable VM setup, scoped commands with flags explained, sample input and labeled output, expected evidence, rollback, cleanup and estimated time. Use isolated networking, no host shares and synthetic data. Label work awaiting guest execution.
5. Give an independent task with acceptance conditions and conceptual, diagnostic and command-level hints. Keep the solution behind explicit reveal.
6. Write a diagnostic scenario that exposes evidence before the root cause. Provide plausible competing hypotheses, a minimally scoped fix, verification and an RCA template.
7. Add five or more free-response prompts, three or more prediction or interpretation tasks, a comparison and a transfer prompt. Give each a stable ID, an expected explanation and a misconception or concept tag. Use deterministic scoring for closed answers and a visible rubric for free responses.
8. Define the four mastery dimensions. Label simulation, recorded and real manual evidence separately. Stage gates require practical evidence or an explicit reasoned override.
9. Cite upstream document sections, checked dates and versions. Record whether each example actually ran. Verify version-specific flags and behavior against the environment before claiming execution.

## Validation

Read the rendered lesson and run its published commands in a disposable guest. Record observed outputs, version, architecture, safety scope and cleanup results in STATUS.md. Use safe synthetic incident evidence. Check the learner path with keyboard navigation and a narrow layout. Regenerate the manifest with `node tools/coverage.mjs` and run the test suites. A module remains in progress until every objective has the required teaching and practice coverage and the real lab or approved version-aware evidence is validated.

## Deterministic study exercises

[Pedagogy engine rules](../PEDAGOGY.md) describes seed portability, evidence and review behavior. Each authored lesson contributes concept-tagged recall, a seeded simulator prediction, a hidden-cause incident and a teach-back. Add specialized formats in the chapter’s `workshops` array with a stable item ID, question ID for its concept tag, prompt, checked answer or rubric, explanation and five progressive hints. A sixth hint comes from the explanation. Keep choice IDs stable across edits and verify wrong-answer reasoning against the associated mechanism. Ensure free-response activities address key concepts, likely mistakes and follow-up reasoning. Use source links alongside technical claims.

Add an observable-state contract in `content/validators.json` with prerequisites, initial state, task, typed criteria, capture tool, safe environment, cleanup, progressive hints and reference solution. Collect the minimum useful fields using reviewed lab-only tools. Distinguish synthetic records from authorized guest observations, test negative cases and document the runtime scope in STATUS.md. Run `node tools/coverage.mjs`, `npm test` and `npm run test:browser` after edits. Restart the server to activate a changed chapter.
