/**
 * GitHub reference probe in the structural exact-lookup tier.
 *
 * A question that names an issue or pull request by number ("widget-repo issue #42",
 * "acme-example/widget-repo#42") resolves the synced GitHub page (slug
 * `gh/<owner>/<repo>/<n>`) even when the question is too long to be
 * lookup-shaped, so ranking can never bury the page the question names.
 * Hermetic PGLite; the tier is tested directly, no embedding provider needed.
 */
import { describe, test, expect, beforeAll, afterAll, beforeEach } from 'bun:test';
import { PGLiteEngine } from '../../src/core/pglite-engine.ts';
import { resetPgliteState } from '../helpers/reset-pglite.ts';
import { applyExactLookupHits, structuralExactLookup } from '../../src/core/search/exact-lookup.ts';
import { parseGithubReferences } from '../../src/core/search/github-reference.ts';
import { _resetSupersedeProbeForTests, hybridSearch } from '../../src/core/search/hybrid.ts';
import { stampEvidence } from '../../src/core/search/evidence.ts';
import { importFromContent } from '../../src/core/import-file.ts';
import { gradePreRerank, gradeRetrievalConfidence } from '../../src/core/search/crag.ts';
import { isAnswerIdentity, isProtectedResult } from '../../src/core/ai/decide/protection.ts';
import type { SearchResult } from '../../src/core/types.ts';

let engine: PGLiteEngine;

beforeAll(async () => {
  engine = new PGLiteEngine();
  await engine.connect({});
  await engine.initSchema();
});
afterAll(async () => { await engine.disconnect(); });
beforeEach(async () => {
  await resetPgliteState(engine);
  _resetSupersedeProbeForTests();
});

const LONG_QUESTION = "On widget-repo issue #42, how many days did the owner answer for the 'extended period' (his first answer)?";

async function issuePage(slug: string, extra: Record<string, unknown> = {}, sourceId?: string) {
  await engine.putPage(slug, { type: 'concept', title: 'Every new widget: folder and two watchers', compiled_truth: 'Answer: 3 days.', ...extra },
    sourceId ? { sourceId } : undefined);
}

describe('parseGithubReferences', () => {
  test('reads repo issue/PR numbers in the common written forms', () => {
    expect(parseGithubReferences('On widget-repo issue #42, how many days')).toEqual([{ repo: 'widget-repo', number: 42 }]);
    expect(parseGithubReferences('see widget-repo PR 7 and widget-repo pull request #8')).toEqual([
      { repo: 'widget-repo', number: 7 }, { repo: 'widget-repo', number: 8 },
    ]);
    expect(parseGithubReferences('Acme-Example/Widget-Repo#42 status')).toEqual([{ owner: 'acme-example', repo: 'widget-repo', number: 42 }]);
    expect(parseGithubReferences('widget-repo#42')).toEqual([{ repo: 'widget-repo', number: 42 }]);
    expect(parseGithubReferences('see https://github.com/Acme-Example/widget-repo/issues/42.')).toEqual([{ owner: 'acme-example', repo: 'widget-repo', number: 42 }]);
    expect(parseGithubReferences('github.com/acme-example/widget-repo/pull/7')).toEqual([{ owner: 'acme-example', repo: 'widget-repo', number: 7 }]);
    expect(parseGithubReferences('ops issue #5 and widget-repo#6')).toEqual([{ repo: 'ops', number: 5 }, { repo: 'widget-repo', number: 6 }]);
  });

  test('reads the reversed, owner-qualified, possessive and PR#N forms', () => {
    const widget = [{ repo: 'widget-repo', number: 42 }];
    const owned = [{ owner: 'acme-example', repo: 'widget-repo', number: 42 }];
    expect(parseGithubReferences('what happened on issue #42 in widget-repo')).toEqual(widget);
    expect(parseGithubReferences('pull request #42 of the widget-repo.')).toEqual(widget);
    expect(parseGithubReferences('Issue #42 on acme-example/widget-repo')).toEqual(owned);
    expect(parseGithubReferences('acme-example/widget-repo issue #42')).toEqual(owned);
    expect(parseGithubReferences("widget-repo's issue #42")).toEqual(widget);
    expect(parseGithubReferences('widget-repo\u2019s issue #42')).toEqual(widget);
    expect(parseGithubReferences('widget-repo: issue 42')).toEqual(widget);
    expect(parseGithubReferences('widget-repo PR#42')).toEqual(widget);
    expect(parseGithubReferences('widget-repo issue#42')).toEqual(widget);
  });

  test('prose without a repo-and-number reference yields nothing', () => {
    expect(parseGithubReferences('what were the three big objections raised in the partner meeting last week')).toEqual([]);
    expect(parseGithubReferences('item #5 on the list')).toEqual([]);
    expect(parseGithubReferences('the issue is that 42 people came')).toEqual([]);
    expect(parseGithubReferences('call 801-555-0100 about issue 3')).toEqual([]);
    expect(parseGithubReferences('fix issue 3 before the release')).toEqual([]);
    expect(parseGithubReferences('see Section#3 of the guide')).toEqual([]);
    // A sentence's period is never part of the repo name.
    expect(parseGithubReferences('Check the status. Issue 9 is open')).toEqual([]);
    expect(parseGithubReferences('widget-repo. Issue 9')).toEqual([]);
  });

  test('at most three distinct references, each once', () => {
    const q = 'aa#1 bb#2 cc#3 dd#4 aa#1';
    expect(parseGithubReferences(q).length).toBe(3);
  });
});

describe('structuralExactLookup GitHub reference probe', () => {
  test('a long question naming repo issue #N resolves the synced issue page', async () => {
    await issuePage('gh/acme-example/widget-repo/42');
    await issuePage('gh/acme-example/widget-repo/420'); // a longer number must not match
    const hits = await structuralExactLookup(engine, LONG_QUESTION, { sourceId: 'default' });
    expect(hits.map((h) => h.slug)).toEqual(['gh/acme-example/widget-repo/42']);
    expect(hits[0].exact_lookup).toBe('reference');
    expect(hits[0].alias_hit).toBeUndefined();
    expect(hits[0].page_id).toBeGreaterThan(0);
  });

  test('owner/repo#N matches only that owner', async () => {
    await issuePage('gh/acme-example/widget-repo/42');
    await issuePage('gh/other-org/widget-repo/42');
    const hits = await structuralExactLookup(engine, 'what did acme-example/widget-repo#42 decide about the folders', { sourceId: 'default' });
    expect(hits.map((h) => h.slug)).toEqual(['gh/acme-example/widget-repo/42']);
  });

  test('a repo-only reference held by two owners is ambiguous: no hit', async () => {
    await issuePage('gh/acme-example/widget-repo/42');
    await issuePage('gh/other-org/widget-repo/42');
    expect(await structuralExactLookup(engine, LONG_QUESTION, { sourceId: 'default' })).toEqual([]);
    // Naming the owner settles it.
    const named = await structuralExactLookup(engine, LONG_QUESTION.replace('widget-repo issue #42', 'other-org/widget-repo#42'), { sourceId: 'default' });
    expect(named.map((h) => h.slug)).toEqual(['gh/other-org/widget-repo/42']);
  });

  test('a deeper slug that LIKE would match is not the issue page', async () => {
    await issuePage('gh/acme-example/extra/widget-repo/42');
    expect(await structuralExactLookup(engine, LONG_QUESTION, { sourceId: 'default' })).toEqual([]);
  });

  test('LIKE metacharacters in the repo name match only themselves', async () => {
    await issuePage('gh/acme-example/myXrepo/42');
    expect(await structuralExactLookup(engine, 'what did my_repo issue #42 decide about the widget folders this week', { sourceId: 'default' })).toEqual([]);
  });

  test('two references in one question resolve both pages', async () => {
    await issuePage('gh/acme-example/widget-repo/42');
    await issuePage('gh/acme-example/ops/5');
    const hits = await structuralExactLookup(engine, 'how does widget-repo issue #42 relate to ops issue #5 and what did they decide', { sourceId: 'default' });
    expect(hits.map((h) => h.slug).sort()).toEqual(['gh/acme-example/ops/5', 'gh/acme-example/widget-repo/42']);
  });

  test('archived sources, rederive-hidden rows and superseded pages never inject', async () => {
    await engine.executeRaw(`INSERT INTO sources (id, name) VALUES ('old-b', 'old-b') ON CONFLICT (id) DO NOTHING`);
    await issuePage('gh/acme-example/widget-repo/42', {}, 'old-b');
    await engine.executeRaw(`UPDATE sources SET archived = true WHERE id = 'old-b'`);
    expect(await structuralExactLookup(engine, LONG_QUESTION, {})).toEqual([]);
    await issuePage('gh/acme-example/widget-repo/43');
    await engine.putPage('notes/canon', { type: 'note', title: 'Canon', compiled_truth: 'current' });
    await engine.addLink('notes/canon', 'gh/acme-example/widget-repo/43', '', 'supersedes', 'manual');
    expect(await structuralExactLookup(engine, LONG_QUESTION.replace('#42', '#43'), { sourceId: 'default' })).toEqual([]);
  });

  test('no synced page: no hit, and the long question stays a no-op', async () => {
    await engine.putPage('notes/widget-repo-42', { type: 'note', title: 'widget-repo issue 42 notes', compiled_truth: 'x' });
    expect(await structuralExactLookup(engine, LONG_QUESTION, { sourceId: 'default' })).toEqual([]);
  });

  test('source isolation and privacy hold for the reference probe', async () => {
    await engine.executeRaw(`INSERT INTO sources (id, name) VALUES ('team-b', 'team-b') ON CONFLICT (id) DO NOTHING`);
    await issuePage('gh/acme-example/widget-repo/42', {}, 'team-b');
    expect(await structuralExactLookup(engine, LONG_QUESTION, { sourceId: 'default' })).toEqual([]);
    expect((await structuralExactLookup(engine, LONG_QUESTION, { sourceIds: ['team-b'] }))[0].source_id).toBe('team-b');
    await issuePage('gh/acme-example/widget-repo/43', { frontmatter: { visibility: 'private' } });
    expect(await structuralExactLookup(engine, LONG_QUESTION.replace('#42', '#43'), { sourceId: 'default', excludePrivate: true })).toEqual([]);
  });

  test('caller filters still apply: excluded slugs, prefixes and types', async () => {
    await issuePage('gh/acme-example/widget-repo/42');
    expect(await structuralExactLookup(engine, LONG_QUESTION, { sourceId: 'default', excludeSlugPrefixes: ['gh/'] })).toEqual([]);
    expect(await structuralExactLookup(engine, LONG_QUESTION, { sourceId: 'default', excludeSlugs: ['gh/acme-example/widget-repo/42'] })).toEqual([]);
    expect(await structuralExactLookup(engine, LONG_QUESTION, { sourceId: 'default', types: ['person'] })).toEqual([]);
  });

  test('a long question with no reference never runs the other probes', async () => {
    await engine.putPage('notes/alpha', { type: 'note', title: 'what were the three big objections raised in the partner meeting last week', compiled_truth: 'x' });
    const titleCandidates = [{ slug: 'notes/alpha', title: 'what were the three big objections raised in the partner meeting last week', source_id: 'default', type: 'note', chunk_text: '', chunk_index: 0, chunk_id: 1, score: 1 }];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    expect(await structuralExactLookup(engine, titleCandidates[0].title, { sourceId: 'default', titleCandidates: titleCandidates as any })).toEqual([]);
  });
});

describe('reference hits never grade a search strong', () => {
  const ref = { slug: 'gh/acme-example/widget-repo/42', source_id: 'default', page_id: 7, exact_lookup: 'reference', score: 1, chunk_text: '', chunk_index: 0, chunk_id: 0, type: 'concept', title: 't' } as unknown as SearchResult;
  test('pre-rerank: a lone reference hit does not skip the reranker; a slug hit still does', () => {
    const base = { candidates: [], query: LONG_QUESTION, aliasCanonicals: [], aliasTokenHop: false, multimodal: false, cosineFloor: 0.9, minGap: 0.05 };
    expect(gradePreRerank({ ...base, exactLookupHits: [ref] }).strong).toBe(false);
    expect(gradePreRerank({ ...base, exactLookupHits: [{ ...ref, exact_lookup: 'slug' }] }).strong).toBe(true);
  });
  test('post-rerank: a reference hit at rank 1 is not an exact_lookup grade', () => {
    expect(gradeRetrievalConfidence([ref]).reason).not.toBe('exact_lookup');
    expect(gradeRetrievalConfidence([{ ...ref, exact_lookup: 'slug' }]).reason).toBe('exact_lookup');
  });
  test('post-rerank: an injected reference hit is skipped and the next row is graded', () => {
    const strong = { ...ref, slug: 'notes/other', page_id: 8, exact_lookup: undefined, rerank_score: 0.97 } as unknown as SearchResult;
    const weak = { ...strong, rerank_score: 0.01 } as unknown as SearchResult;
    const inserted = applyExactLookupHits([{ ...strong }], [ref]);
    expect(inserted[0].exact_lookup_inserted).toBe(true);
    expect(gradeRetrievalConfidence(inserted)).toEqual(gradeRetrievalConfidence([strong]));
    expect(gradeRetrievalConfidence(inserted).level).toBe('strong');
    expect(gradeRetrievalConfidence(applyExactLookupHits([{ ...weak }], [ref])).level).toBe('weak');
    expect(gradeRetrievalConfidence(applyExactLookupHits([], [ref])).level).toBe('weak');
  });
  test('post-rerank: a reference hit promoted from the reranked pool is graded on its own rerank score', () => {
    const organicTop = { ...ref, exact_lookup: undefined, rerank_score: 0.97 } as unknown as SearchResult;
    const low = { ...ref, slug: 'notes/other', page_id: 8, exact_lookup: undefined, rerank_score: 0.05 } as unknown as SearchResult;
    const [promoted] = applyExactLookupHits([{ ...organicTop }, low], [ref]);
    expect(promoted.exact_lookup).toBe('reference');
    expect(promoted.rerank_score).toBe(0.97);
    expect(promoted.exact_lookup_inserted).toBeUndefined();
    expect(gradeRetrievalConfidence([promoted, low])).toEqual(gradeRetrievalConfidence([organicTop, low]));
    expect(gradeRetrievalConfidence([promoted, low]).level).toBe('strong');
    expect(gradeRetrievalConfidence([promoted]).level).toBe('strong');
    expect(gradeRetrievalConfidence([{ ...promoted, rerank_score: 0.01 }, { ...low, rerank_score: 0.97 }]).level).toBe('weak');
  });
  test('pipeline order: inserting the hit, then stamping evidence on every row, still grades the next row', () => {
    const top = { ...ref, slug: 'notes/other', page_id: 8, exact_lookup: undefined, rerank_score: 0.97 } as unknown as SearchResult;
    const low = { ...top, slug: 'notes/low', page_id: 9, rerank_score: 0.05 } as unknown as SearchResult;
    const organic = [{ ...top }, { ...low }];
    stampEvidence(organic);
    const injected = applyExactLookupHits([{ ...top }, { ...low }], [ref]);
    stampEvidence(injected);
    expect(injected[0].exact_lookup).toBe('reference');
    expect(injected[0].evidence).toBeDefined();
    expect(gradeRetrievalConfidence(injected)).toEqual(gradeRetrievalConfidence(organic));
    const promoted = applyExactLookupHits([{ ...top, slug: ref.slug, page_id: 7 }, { ...low }], [ref]);
    stampEvidence(promoted);
    expect(gradeRetrievalConfidence(promoted).level).toBe('strong');
  });
  test('decide: a reference hit stays protected but is not answer identity', () => {
    expect(isProtectedResult(ref)).toBe(true);
    expect(isAnswerIdentity(ref)).toBe(false);
    expect(isAnswerIdentity({ ...ref, exact_lookup: 'slug' })).toBe(true);
  });
});

describe('reference hit through hybridSearch', () => {
  test('an inserted issue page leads the results but the grade reads the organic rows', async () => {
    // The issue page shares no words with the question, so only the reference probe can bring it in.
    await importFromContent(engine, 'gh/acme-example/widget-repo/42', '---\ntype: concept\ntitle: Zebra\n---\nZebra only.\n', { sourceId: 'default', noEmbed: true });
    await importFromContent(engine, 'notes/talk', '---\ntype: note\ntitle: Widget talk\n---\nwidget-repo issue 42 days extended period: the owner agreed to three days.\n', { sourceId: 'default', noEmbed: true });
    const q = 'widget-repo issue #42 days extended period';
    const res = await hybridSearch(engine, q, { sourceId: 'default', reranker: { enabled: false, topNIn: 0, topNOut: null } as any });
    expect(res[0].slug).toBe('gh/acme-example/widget-repo/42');
    expect(res[0].exact_lookup).toBe('reference');
    const organic = res.filter((r) => r.exact_lookup === undefined);
    expect(organic.length).toBeGreaterThan(0);
    expect(gradeRetrievalConfidence(res, { query: q })).toEqual(gradeRetrievalConfidence(organic, { query: q }));
  }, 120000);
});
