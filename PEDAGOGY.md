# AI-free pedagogy engine

The local Node server compiles authored Markdown and sends versioned lesson data to the static browser modules. The browser grades exercises, runs simulations, builds plans and stores progress. Its content security policy restricts application connections to the local origin. Primary-source links open only on learner navigation. Docker, Kubernetes and isolated guest tools are optional learning environments.

## Learning sequence

The curriculum defines the order of 106 modules. Every authored lesson has a Study tab with a mechanism and worked example, teach-back and concept mapping, prediction and observation, independent practice, an incident, transfer and documentation reading. The existing simulators pair visual events with text and packet or state details. Their controls let learners change one variable at a time, compare results and revisit assumptions. Stage F and L practicals provide open-ended project cases. The engineering journal records reflection, incident reasoning, follow-up tasks and concepts to retrieve later.

The bank compiles the authored questions, incident evidence and model predictions into exercises. Dedicated workshop activities add formats that need bespoke answers, such as diagram reconstruction, configuration correction and field inspection. Each item has a module-prefixed concept ID. Module roots inherit every curriculum prerequisite. Authored concept nodes depend on their module root and any explicit concept dependencies in the study catalogue. The validator rejects missing nodes and cycles. Curriculum content status is tracked separately in the generated coverage manifest.

## Grading and hints

Links carry an unsigned 32-bit seed. The engine mixes it with the exercise key using a fixed 32-bit hash, advances a fixed linear congruential generator, chooses simulation inputs and shuffles choices with Fisher–Yates. Choice IDs represent the authored choices, so shuffling preserves the expected answers and misconception IDs. Cumulative tests select at most one objective exercise per available module of the selected stage. Identical item IDs, content versions and seeds reproduce the same scenarios and order.

Answer checks use curated choices, sets, ordered identifiers, accepted text expressions or deterministic model assertions. The free-text engine presents a reference, expected concept, common reasoning errors, checklist and follow-up question. The learner evaluates their own response. A hidden-root-cause exercise scores the leading hypothesis and asks for a falsification or verification step.

Level 0 records independent work. Levels 1–5 reveal the guiding question, subsystem, approach, command or configuration area, and partial solution in order. Level 6 gives the worked answer. Reveals persist independently from submissions. The attempt records the highest level revealed for the seed, plus help on the same exercise within the current review window. Practice after a hint can identify a correct answer. Independent evidence requires level 0 and a first attempt or a spaced review that is due. Confidence is recorded before the feedback, and feedback prompts learners to examine a high-confidence error or a correct low-confidence guess.

## Spaced review algorithm

The scheduler derives reviews from recorded history in timestamp order. Its interval ladder is 1, 3, 7, 14, 30 and 60 days, where a day is 24 elapsed hours. This is a fixed interval ladder with adaptive promotion and lapse handling.

- An independently correct objective answer at confidence 3 or above starts at one day. Another qualifying attempt at or after the due time advances one step. A qualifying answer before the due time leaves the interval and streak in place.
- An ordinary lapse, low-confidence answer, assisted answer or self-reported answer when due returns to one day and clears the independent success streak. A wrong answer at confidence 4 or 5 returns in six hours. An early lapse or early level 5–6 attempt can bring the original due time forward.
- After an update, the scheduled review uses the next seed, wrapping at 2³². Simulations may vary inputs, while curated items can retain the same prompt. Successive relearning takes two qualifying successes on the same exercise with the second at or after the scheduled due time.
- Practical observations enter the practical evidence dimension. Retrieval exercises drive the review schedule.

The planner orders activities by deterministic priority and prerequisites, then earliest due time, curriculum order and stable ID. A high-confidence misconception or prior stage practical can lead the session. A recently failed concept dependency redirects remediation. Other candidates include due reviews, the next sequential module, weak concepts and pending lab work. The retention and practical-work preferences raise their respective activities. The planner alternates concepts when candidates share priority and fits the session budget using estimated exercise or starting time.

## Evidence and isolation

Skill Evidence tracks theoretical understanding, mental models, implementation, troubleshooting, retention, transfer, architectural reasoning and independence. A correct unassisted objective exercise can verify the specific skill it assessed. Retention requires repeated spaced recall and independence requires unassisted success in multiple dimensions. The curriculum also has an evidence-based gate with pre-existing self-assessment, a learner-reported VM record and prerequisite requirements.

Practical contracts compare whitelisted fields of submitted JSON to typed expected values. Results identify simulation assertions, submitted state, synthetic fixtures and rubric self-assessment. Input provenance is learner-supplied. The browser retains only exercise outcome metadata, not submitted JSON, commands or free-text answers. The engineering journal and imported prose are sanitized and rendered as text. Journal entries and skill evidence are available in the Markdown portfolio.

Downloadable collectors are for explicitly authorized isolated labs. The app serves them as data and has no execution endpoint, Docker socket or Kubernetes credentials. The permission collectors inspect a fixed file in the learner’s scratch directory. The L07 observer checks a fixed unit and loopback listener in the authorized guest. The Docker and Kubernetes cards are read-only synthetic examples of selected API fields. Their checks describe the fixture scope and preserve the coverage status of the related curriculum modules.
