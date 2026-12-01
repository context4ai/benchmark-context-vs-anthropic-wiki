**Fewer calls.** A Haiku answer on the Context side makes 6.3 tool calls on average, against 7.5 on the Anthropic Wiki side. Context answers read the query procedure once, search the knowledge one to two times and open about one page. Anthropic Wiki answers open the index map about twice, search, open a node and almost always read the red-flag digest.

**Less text.** Context answers read 31 KB of knowledge per answer, Anthropic Wiki answers 56 KB. The wiki's `_index.md` alone is 40 KB, and Haiku answerers open it about twice per answer, reading 22 KB of it on average. The Context side's fixed reading is its 9 KB query procedure.

**Dense pages instead of many small files.** 14 topic pages of 17–32 KB each put the facts for a question in one or two places. The wiki spreads the same facts over 179 files, so an answerer has to look up where to go before it can read.

**Smaller accumulated prompts.** Every tool result stays in the conversation and is read again, from cache, on each following request. Fewer and smaller results mean 199k prompt tokens per Haiku answer (cache included) against 294k, and 1.3 fewer requests.

**Sonnet levels it out.** Sonnet answerers on the Anthropic Wiki side are more frugal than Haiku ones: 5.3 calls and 25 KB read per answer. Both sides then cost $0.102 per answer and take 24–25 s.

**Most of the cost is fixed.** Each answer is a fresh Claude Code sub-agent, which first writes its system prompt and tool definitions to the cache: 52–67% of an answer's cost is cache writes, the same on both sides. That is also why the absolute costs here are about 1.6–1.9 times the official notebook's figures ($0.0056 per Haiku answer and $0.064 per Sonnet answer when reading the wiki). Both sides ran in the same environment, so the comparison between them holds; the absolute numbers do not transfer to Managed Agents.
