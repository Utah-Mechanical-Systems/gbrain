/**
 * GitHub issue and pull request references in a query, for the structural
 * exact-lookup tier (exact-lookup.ts).
 *
 * A question that names an item by number ("widget-repo issue #42",
 * "acme-example/widget-repo#42") points at one synced GitHub page, slug
 * `gh/<owner>/<repo>/<n>` (github-source.ts). Ranking alone can bury that
 * page under pages that talk about the same topic, so the tier resolves it
 * directly. Pure: parsing only; the page read lives in exact-lookup.ts.
 *
 * Written forms read (case-insensitive):
 *   github.com/owner/repo/issues/N, github.com/owner/repo/pull/N
 *   owner/repo#N
 *   repo#N
 *   [owner/]repo['s|:] issue|issues|pr|pull|pull request #N   (the `#` is optional; `PR#N` too)
 *   issue|pr|pull request #N in|on|of [owner/]repo
 * A word that is not plausibly a repo name ("the issue 3", "fix issue 3",
 * "Section#3") is skipped. A false reference still costs one indexed slug
 * read and finds nothing, since only `gh/` pages can match.
 */

export interface GithubReference {
  owner?: string;
  repo: string;
  number: number;
}

/** References read from one query; more are ignored. */
export const MAX_GITHUB_REFERENCES = 3;

// A name ends on a letter or digit, so a sentence's period is never part of it.
const NAME = '[a-z0-9](?:[a-z0-9._-]*[a-z0-9])?';
const GITHUB_URL = new RegExp(`github\\.com/(${NAME})/(${NAME})/(?:issues|pull)/(\\d{1,7})\\b`, 'gi');
const OWNER_REPO_HASH = new RegExp(`(?<![\\w./-])(${NAME})/(${NAME})#(\\d{1,7})\\b`, 'gi');
const REPO_HASH = new RegExp(`(?<![\\w./#-])(${NAME})#(\\d{1,7})\\b`, 'gi');
const KIND = '(?:issues?|prs?|pull(?:\\s+request)?)';
const REPO_KIND_NUMBER = new RegExp(`(?<![\\w./-])(?:(${NAME})/)?(${NAME})(?:['\u2019]s|:)?\\s+${KIND}(?:\\s*#|\\s+)(\\d{1,7})\\b`, 'gi');
const KIND_NUMBER_IN_REPO = new RegExp(`(?<![\\w./-])${KIND}(?:\\s*#|\\s+)(\\d{1,7})\\s+(?:in|on|of)\\s+(?:the\\s+)?(?:(${NAME})/)?(${NAME})(?![\\w/-])`, 'gi');

/** Words that precede "issue N" in prose and are never the repo meant. */
const NOT_A_REPO = new Set([
  'a', 'an', 'the', 'this', 'that', 'these', 'those', 'its', 'his', 'her', 'their', 'our', 'my', 'your',
  'about', 'on', 'of', 'in', 'for', 'to', 'from', 'with', 'by', 'at', 'and', 'or', 'which', 'what', 'same',
  'open', 'closed', 'new', 'old', 'first', 'last', 'next', 'github', 'see', 'per', 're',
  'fix', 'fixes', 'fixed', 'close', 'closes', 'resolve', 'resolves', 'resolved', 'ref', 'refs', 'mention', 'mentions',
  'file', 'filed', 'raise', 'raised', 'report', 'reported', 'track', 'tracking', 'comment', 'reply', 'is', 'was',
  'issue', 'issues', 'pr', 'prs', 'pull', 'request',
  'section', 'step', 'page', 'chapter', 'part', 'line', 'item', 'task', 'ticket', 'bug', 'question', 'note', 'row',
]);

function plausibleRepo(name: string): boolean {
  return name.length >= 2 && !/^\d+$/.test(name) && !NOT_A_REPO.has(name);
}

/** The GitHub references a query names, in order of first appearance, deduped, at most MAX_GITHUB_REFERENCES. */
export function parseGithubReferences(query: string): GithubReference[] {
  const found: Array<{ at: number; ref: GithubReference }> = [];
  const taken: Array<[number, number]> = [];
  const overlaps = (start: number, end: number) => taken.some(([s, e]) => start < e && end > s);
  const add = (at: number, end: number, ref: GithubReference) => {
    if (overlaps(at, end) || !plausibleRepo(ref.repo) || (ref.owner !== undefined && !plausibleRepo(ref.owner))) return;
    if (!Number.isSafeInteger(ref.number) || ref.number <= 0) return;
    taken.push([at, end]);
    found.push({ at, ref });
  };
  for (const m of query.matchAll(GITHUB_URL)) {
    add(m.index!, m.index! + m[0].length, { owner: m[1].toLowerCase(), repo: m[2].toLowerCase(), number: Number(m[3]) });
  }
  for (const m of query.matchAll(OWNER_REPO_HASH)) {
    add(m.index!, m.index! + m[0].length, { owner: m[1].toLowerCase(), repo: m[2].toLowerCase(), number: Number(m[3]) });
  }
  for (const m of query.matchAll(REPO_HASH)) {
    add(m.index!, m.index! + m[0].length, { repo: m[1].toLowerCase(), number: Number(m[2]) });
  }
  for (const m of query.matchAll(REPO_KIND_NUMBER)) {
    add(m.index!, m.index! + m[0].length, { ...(m[1] ? { owner: m[1].toLowerCase() } : {}), repo: m[2].toLowerCase(), number: Number(m[3]) });
  }
  for (const m of query.matchAll(KIND_NUMBER_IN_REPO)) {
    add(m.index!, m.index! + m[0].length, { ...(m[2] ? { owner: m[2].toLowerCase() } : {}), repo: m[3].toLowerCase(), number: Number(m[1]) });
  }
  const out: GithubReference[] = [];
  const seen = new Set<string>();
  for (const { ref } of found.sort((a, b) => a.at - b.at)) {
    const key = `${ref.owner ?? '*'}/${ref.repo}#${ref.number}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(ref);
    if (out.length >= MAX_GITHUB_REFERENCES) break;
  }
  return out;
}
