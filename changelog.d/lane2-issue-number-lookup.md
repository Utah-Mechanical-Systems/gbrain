**A search that names a GitHub issue or pull request by number now returns that item's synced page first.**

<!-- behavior-change: github_reference_lookup -->

### Changed
- The exact-lookup tier reads GitHub references from any query, however long: `owner/repo#N`, `repo#N`, `repo issue #N` (also `issues`, `PR`, `pull request`, with or without `#`) and `github.com/owner/repo/issues/N` or `/pull/N` links. When the synced page `gh/<owner>/<repo>/<n>` exists and the caller can read it, it goes to the top (`exact_lookup: reference`). Before, a question such as "on widget-repo issue #42, how many days did they agree to?" was too long for the tier, and ranking could bury the page it named.
- A repo name held by two owners with no owner in the query is ambiguous and injects nothing. Reference hits never grade a search strong, so the reranker still orders the other results: a question about an issue may want a page that discusses it.
- Prose that names no reference still skips the tier, and so do look-alikes with no repo name ("fix issue 3", "Section#3"). A phrase that reads as a repo and a number but is not one ("issue 42 in progress") costs one indexed slug read that finds nothing.
- The confidence grade never counts a reference hit as strong by itself: a page inserted from outside the results is marked (`exact_lookup_inserted`) and skipped, so the next result is graded, and a page moved up from the results is graded on its own rerank score and evidence.
