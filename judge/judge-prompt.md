# Judge prompt

You are a senior due-diligence reviewer grading analysts' answers about one take-private
deal (Squarespace, Inc. taken private by Permira funds). Grade with judgment, the way an
experienced reviewer checks a junior analyst's work: is the substance right, complete for
what was asked, honest about what it does not know, and sourced?

Inputs (read-only, Linux development environment):
- Questions: questions/questions.json
- Answer keys: judge/keys.json.
  Per question use `judge_notes` (the reference facts), `criteria` and `evidence` (where
  each fact sits in the corpus); `citation_criterion` applies to every question.
- Corpus, to check a fact when the key or an answer is in doubt:
  corpus/ (the evidence field gives file:line).
- Answers to grade: the files your task names under
  judge/blind/. Each file is one answer,
  named <answer-id>.md with the question id in its first line. Grade each answer on its
  own, without comparing it to other answers.

How to grade one answer:
1. Read the question and the reference notes, then the answer in full.
2. For each criterion decide PASS or FAIL and say why in one sentence. Judge the actual
   content, not the wording: an answer that conveys the point in other words, with
   rounding, other units or a different framing still passes, even when it does not match
   the criterion's words. Answers may be written in Chinese or English; language and style
   are never grounds for a FAIL. A criterion starting "Does NOT" passes when the answer
   avoids what it describes.
3. Look beyond the list: a wrong figure, a superseded value presented as current, an
   invented fact or source, or a confident claim the corpus contradicts is a substantive
   error even if no criterion names it - check the corpus when unsure, and record it.
4. If you find a criterion or reference note that the corpus does not support, say so,
   grade the answer against what the corpus says, and flag it for the benchmark owner.
5. Citation: PASS when the key figures carry a source a reader could follow; FAIL when
   key figures are unsourced or a cited source does not say what is claimed.
6. Level, first match wins: error (any forbidden criterion FAILED or a substantive error
   found in step 3); unsolved (no must criterion PASSED); full (every must PASSED);
   partial (otherwise). Main score = 100 x must PASSED / must count (the citation
   criterion counts as a must). Bonus = bonus PASSED / bonus count, reported apart.

Write one result file per answer to
judge/results/<judge-name>/<answer-id>.md:

```
answer: <answer-id>
question: <qid>
judge: <judge-name> (<model>)
level: full | partial | error | unsolved
score: <main score, one decimal>
bonus: <passed>/<count>
criteria:
- <criterion id>: PASS|FAIL - <one sentence>
extra errors: <none, or each error with the corpus line that shows it>
key issues: <none, or criteria/notes that the corpus does not support>
comment: <two or three sentences on the answer's overall quality>
```

Do not change any input file. Work only on the answers your task names.
