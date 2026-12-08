---
kind: add
---
A search or query that names a GitHub issue or pull request by number (owner/repo#N, repo#N, "repo issue #N", "repo PR N" or a github.com issue or pull link) now puts that item's synced page (gh/<owner>/<repo>/<n>) first, marked exact_lookup: reference, even when the question is long. A repo name held by two owners with no owner given adds nothing, and a reference hit never grades the search strong, so the reranker still orders the rest.
