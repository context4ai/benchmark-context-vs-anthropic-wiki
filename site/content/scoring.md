## 1. What is evaluated

Only the **final answer** a sub-agent wrote is graded. Its tool calls are kept and analysed separately ([Answering](#/toolcalls)), but no answer gains or loses points for how it searched.

The reference material is checked too. For each question, the notes published with the quickstart were split into criteria, and every fact was tied to the corpus lines that state it (`judge/keys.json`). The judge was told to check a fact against the corpus whenever a key or an answer was in doubt, and to flag any criterion or note the corpus does not support. Those flags led to four rulings during grading (section 5).

## 2. Two scoring layers

**a. Criteria.** Each question has PASS/FAIL criteria derived from the official notes: *must* points and *forbidden* behaviour. One citation criterion applies to every question and counts as a must. This is the per-criterion style of [Harvey LAB](https://github.com/harveyai/harvey-labs).

<!-- main-score -->
> Main score = must criteria passed (including the citation criterion) ÷ must criteria × 100

<!-- /main-score -->

**b. Four levels.** Each answer also gets one level:

| Level | Rule |
| --- | --- |
| Fully solved (`full`) | Every must criterion passed, no forbidden criterion broken, no substantive error found |
| Partially solved (`partial`) | Correct, useful content, but at least one must criterion failed; no substantive error |
| Substantive error (`error`) | A forbidden criterion is broken, or a substantive error is found (section 3) |
| Unsolved (`unsolved`) | No must criterion passed |

**Grading order:** look for substantive errors first, then judge how much of the request is covered. Correct content does not offset a substantive error, so an answer can pass every must criterion and still be at the error level.

## 3. Substantive errors

Any one of these, once confirmed against the corpus, makes an answer a substantive error:

1. the core conclusion is wrong;
2. a key recommendation would lead the reader to do the wrong thing;
3. deciding evidence is fabricated;
4. an unverified situation is asserted as confirmed fact;
5. a necessary condition is left out, turning the answer into a wrong unconditional statement.

Breaking a **forbidden criterion** also counts, for example giving an FY2025 revenue figure for q04 or naming an individual when the question says not to. Typos and loose wording that change no conclusion are only noted.

How this benchmark's 12 error-level answers map onto these situations (details and evidence: [Accuracy › Substantive errors](#/results?s=evidence)):

| Kind in this benchmark | Situation | Anthropic Wiki | Context |
| --- | --- | --- | --- |
| Absence claim: says a fact is unavailable although the sources hold it | 4, asserting an unverified absence as fact; also 1 when it changes the conclusion | 1 | 1 |
| The superseded $44.00 price presented as current | 5, the "superseded" condition is missing | 2 | 0 |
| Names an individual although the question forbids it | Forbidden criterion | 2 | 4 |
| Other factual error, such as a wrong total or a claim the corpus contradicts | 1 or 3 | 1 | 1 |

In total, 6 Anthropic Wiki answers and 6 Context answers are at the error level.

The quickstart itself lists "Treat absence claims as hypotheses" among its design rules, because in Anthropic's own testing extraction, query answers, judging and its own answer keys at times made false "not disclosed" claims ([notebook](https://github.com/anthropics/claude-quickstarts/blob/4a4224bdf0e9cfb3332167b69c90457403813625/managed-agents/knowledge-wiki/distill_documents_into_knowledge_wiki.ipynb), "What it costs").

## 4. Fairness rules

- **Meaning over wording.** Rounding, other units, other phrasing, a different valid evidence path or a short answer all pass when the substance is right. Reference text, fixed wording and headings are not matched.
- **Form is not scored.** Length, tables or paragraphs, the order of tools and whether the search process is shown earn nothing and lose nothing, unless the form hides a key condition or creates ambiguity.
- **Language is not scored.** Two answers written in Chinese were graded like the others.
- **Citations are required here** because the shared answer prompt (`questions/answer-prompt.md`) asks both sides to cite a source for every fact. A citation passes when a reader could follow it to the stated figure.

## 5. Grading process

1. **Frozen inputs.** The questions (`questions/questions.json`) and criteria (`judge/keys.json`) were fixed before answering and never shown to answerers. Build and answer sessions could not read the judge folder.
2. **Fresh session per answer.** Every answer comes from a new sub-agent with the same prompt; only the paragraph describing the knowledge differs between sides.
3. **Blind grading.** Answers were copied under random ids (`judge/blind/`) and shuffled into 12 batches of 10 (`judge/batches/`). The id map (`judge/blind-map.json`) was kept away from the judge until grading was done. Each batch was graded by a fresh judge sub-agent following `judge/judge-prompt.md`, with no background on the systems or the goal.
4. **One judge.** A Claude Opus 5.5 judge graded all 120 answers (`judge/results/opus/`).
5. **Rulings and re-grades.** Four rulings were made during grading, and every answer they affect was graded again. The rulings are recorded under `rulings` in `judge/answer-keys.json`:
   - **q04**: an answer may quote the merger proxy's 2025 management projection if it labels it clearly as a projection, not as reported revenue.
   - **q09**: the filings list the debt commitment parties but do not say which one leads, so naming a lead or leaving it out does not matter.
   - **q10**: General Atlantic's fund-level holding is 15,569,418 shares. The 15,586,169 row in the proxy table also includes shares held by an individual, so it is not the fund-level figure.
   - **q10**: for the Accel funds, the voting percentage is not required, and the six fund-level amounts are accepted in place of their 14,514,196 total.

## 6. Calibration

One model judge graded every answer. This is a model-graded evaluation, not human calibration:

- no human-labelled samples were graded;
- no second judge was used, so there is no inter-judge agreement figure;
- no order-swap check was run (each answer was graded on its own, never side by side);
- no short-versus-long or paragraph-versus-table calibration samples were run.

The two sides cite in different formats, so the judge could in principle guess an answer's side, even though it got no background.

## 7. Statistics and denominators

- Each side and answer model has **N = 10 questions × 3 answers = 30 answers**; each question is answered 3 times per model. Every level rate divides by N, and a partial answer never counts as half.
<!-- main-score -->
- Main scores are averaged per question over its 3 answers, then over the 10 questions. The 95% interval is a t-interval over the 10 question means. Sides are compared per question with the same model (paired difference).
<!-- /main-score -->
- With 10 questions, one build per side and three correlated answers per question, differences in level counts show a direction, not significance.

## 8. The official evaluation

The [knowledge-wiki quickstart](https://github.com/anthropics/claude-quickstarts/tree/main/managed-agents/knowledge-wiki) reports its own benchmark:

- 21 questions with answer keys about the same documents, over 27 build runs (each consolidated into three wikis) with the notebook's default models. Each build run extracted the documents once and consolidated them into three wikis; each analyst model then answered the questions three times from each wiki and from the raw documents ([notebook](https://github.com/anthropics/claude-quickstarts/blob/4a4224bdf0e9cfb3332167b69c90457403813625/managed-agents/knowledge-wiki/distill_documents_into_knowledge_wiki.ipynb), "What it costs");
- each answer scored out of 100 by two judge models, with 95% intervals;
- Claude Haiku 5.5 from the wiki: 91.9 ± 0.7 at $0.0056 an answer;
- Claude Sonnet 5.5 on the raw documents: 92.8 ± 0.5 at $0.086;
- Claude Sonnet 5.5 from the wiki: 92.6 ± 0.6 at $0.064;
- Claude Haiku 5.5 on the raw documents: 88.9 ± 0.6 at $0.0066;
- per judge, a Haiku analyst on the wiki scored 93.7 and 90.2, against 94.5 and 91.1 for a Sonnet analyst on the raw documents;
- the benchmark ran with an earlier wording of two prompts (the notebook names the wiki analyst's "not found" wording and the lead agent's prompt);
- the build: about $19 on the benchmark's average ($4 to extract, $15 to consolidate), about $16 for the build recorded in the notebook.

**Not public:** the 21 benchmark questions and their answer keys, the scoring rubric and the judge models. The 10 questions used here are the ones the notebook publishes (4 demo questions and a 6-question held-out battery, with short notes), so this benchmark wrote its own criteria from those notes.

**Not comparable:** the official scores and this site's results use different questions, criteria and judges. The official costs come from Managed Agents; here every answer is a Claude Code sub-agent with a heavier fixed prompt, so costs here are about 1.6–1.9 times higher on both sides.

## 9. Method references

The levels, sampling and recording conventions on this page are this project's choices, not an industry standard. They draw on:

| Source | What was borrowed |
| --- | --- |
| [SimpleQA](https://openai.com/index/introducing-simpleqa/) (OpenAI) | Separate correct, incorrect and not attempted; a refusal is neither an error nor a success |
| [FACTS Grounding](https://deepmind.google/blog/facts-grounding-a-new-benchmark-for-evaluating-the-factuality-of-large-language-models/) (Google DeepMind) | Judge whether the request is addressed and whether the facts are grounded as two separate checks |
| [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) (Anthropic) | Grade the outcome, not a fixed tool order; keep the full trace to explain results |
| [Ragas Factual Correctness](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/factual_correctness/) and [Faithfulness](https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/) | Agreeing with the material read is not the same as being correct. This explains absence claims: an answer can be faithful to the files it opened and still be wrong about the knowledge as a whole |
| [Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena](https://arxiv.org/abs/2306.05685) | Model judges show position, verbosity and self-preference bias; anonymize, use several judges and check consistency |
| [Harvey LAB](https://github.com/harveyai/harvey-labs) | Per-criterion PASS/FAIL grading with a judge prompt |
| [Knowledge-wiki notebook, design rules](https://github.com/anthropics/claude-quickstarts/blob/4a4224bdf0e9cfb3332167b69c90457403813625/managed-agents/knowledge-wiki/distill_documents_into_knowledge_wiki.ipynb) (Anthropic) | "Treat absence claims as hypotheses": the official rule behind the absence-claim kind in section 3 |
| [Knowledge-wiki quickstart](https://github.com/anthropics/claude-quickstarts/tree/main/managed-agents/knowledge-wiki) and [The components of agent memory](https://www.anthropic.com/research/components-of-agent-memory) (Anthropic) | The system under test, its published questions and notes, and the memory design it implements |
