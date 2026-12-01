Build the knowledge wiki at builds/anthropic-wiki/wiki from the source documents mounted under builds/anthropic-wiki/session/uploads/corpus, grouped into the batch directories listed below.

<batches>
builds/anthropic-wiki/session/uploads/corpus/batch-01
builds/anthropic-wiki/session/uploads/corpus/batch-02
builds/anthropic-wiki/session/uploads/corpus/batch-03
builds/anthropic-wiki/session/uploads/corpus/batch-04
builds/anthropic-wiki/session/uploads/corpus/batch-05
builds/anthropic-wiki/session/uploads/corpus/batch-06
builds/anthropic-wiki/session/uploads/corpus/batch-07
builds/anthropic-wiki/session/uploads/corpus/batch-08
builds/anthropic-wiki/session/uploads/corpus/batch-09
builds/anthropic-wiki/session/uploads/corpus/batch-10
builds/anthropic-wiki/session/uploads/corpus/batch-11
builds/anthropic-wiki/session/uploads/corpus/batch-12
builds/anthropic-wiki/session/uploads/corpus/batch-13
builds/anthropic-wiki/session/uploads/corpus/batch-14
builds/anthropic-wiki/session/uploads/corpus/batch-15
builds/anthropic-wiki/session/uploads/corpus/batch-16
builds/anthropic-wiki/session/uploads/corpus/batch-17
builds/anthropic-wiki/session/uploads/corpus/batch-18
builds/anthropic-wiki/session/uploads/corpus/batch-19
builds/anthropic-wiki/session/uploads/corpus/batch-20
builds/anthropic-wiki/session/uploads/corpus/batch-21
builds/anthropic-wiki/session/uploads/corpus/batch-22
builds/anthropic-wiki/session/uploads/corpus/batch-23
builds/anthropic-wiki/session/uploads/corpus/batch-24
builds/anthropic-wiki/session/uploads/corpus/batch-25
</batches>

You have four predefined agents. "wiki-extractor" reads one batch of documents and files what they say into the wiki. "wiki-resolver" works the wiki's open questions once every batch has been extracted. "wiki-analyzer" re-reads one batch against the wiki and adds what was missed, once the resolver is done. "wiki-organizer" tidies the whole wiki once the analyzers are done. Run this as one workflow run and tell me what happened.
