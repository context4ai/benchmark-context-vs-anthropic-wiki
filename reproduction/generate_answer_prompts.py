#!/usr/bin/env python3
"""Generate one answer prompt per (side, model, run, question) from the shared template.

Usage: python3 -I generate_answer_prompts.py <benchmark dir>
Writes <side>-answer/prompts/<model>/run-<n>/<qid>.txt for sides anthropic and context,
models haiku and sonnet, runs 1..3; each prompt names its answer path
<benchmark dir>/<side>-answer/<model>/run-<n>/<qid>.md.
"""
import json, sys
from pathlib import Path

B = Path(sys.argv[1]).resolve()
T = (B / "question/answer-prompt.md").read_text()
Q = {q["id"]: q["question"] for q in json.loads((B / "question/questions.json").read_text())["questions"]}
n = 0
for side in ("anthropic", "context"):
    K = (B / f"question/knowledge-{side}.md").read_text().strip()
    for model in ("haiku", "sonnet"):
        for run in (1, 2, 3):
            d = B / f"{side}-answer/prompts/{model}/run-{run}"
            d.mkdir(parents=True, exist_ok=True)
            for qid, question in Q.items():
                answer = B / f"{side}-answer/{model}/run-{run}/{qid}.md"
                (d / f"{qid}.txt").write_text(T.replace("{{KNOWLEDGE}}", K).replace("{{QID}}", qid)
                                              .replace("{{QUESTION}}", question).replace("{{ANSWER_PATH}}", str(answer)))
                n += 1
print(f"{n} prompts")
