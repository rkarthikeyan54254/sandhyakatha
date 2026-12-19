#!/usr/bin/env node
/** Compiles content/ into what the app actually ships:
 *    public/data/index.json    every story's card data, no bodies (small, always cached)
 *    public/data/s/<id>.json   one story with its bodies, fetched on demand
 *    public/data/lexicon.json  pronunciation and glosses
 *  Gated stories are included but flagged; the client decides whether to show them. */
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { approvedHeroUrl } from './lib/media.mjs';
const ROOT = new URL('..', import.meta.url).pathname;
const read = p => JSON.parse(readFileSync(join(ROOT, p), 'utf8'));
mkdirSync(join(ROOT, 'public/data/s'), { recursive: true });

const canon = read('content/canon.json').canon;
const media = read('content/media.json').stories ?? {};

function approvedHero(s) {
  return approvedHeroUrl({
    root: ROOT,
    story: s,
    media,
    warn: msg => console.warn(`media: ${msg}`)
  });
}

const index = [];
for (const f of readdirSync(join(ROOT, 'content/stories')).filter(f => f.endsWith('.json')).sort()) {
  const s = read(`content/stories/${f}`);
  if (s.status !== 'published') continue;
  const hero = approvedHero(s);
  const full = s.lengths.full;
  if (full?.minutes !== 6) throw new Error(`${s.id}: a six-minute Full is required for publication`);
  const builtStory = { ...s, lengths: { full }, ...(hero ? { hero } : {}) };
  const builtStoryJson = JSON.stringify(builtStory);
  const storyRevision = createHash('sha256').update(builtStoryJson).digest('hex').slice(0, 12);
  writeFileSync(join(ROOT, `public/data/s/${s.id}.json`), builtStoryJson);
  index.push({
    id: s.id, title: s.title, tease: s.tease, version: s.version, storyRevision, ...(hero ? { hero } : {}),
    corpus: s.source.corpus, tradition: s.source.tradition, work: s.source.work,
    locus: s.source.locus, stability: s.source.stability,
    minAge: s.audience.minAge, sensitivity: s.audience.sensitivity ?? [],
    gated: !!s.audience.gated, careNote: s.audience.careNote ?? null,
    values: s.values, calendar: s.calendar ?? {},
    characters: s.characters.filter(c => c.role !== 'mentioned').map(c => c.ref),
    minutes: { full: full.minutes },
    linked: s.linked ?? null
  });
}
writeFileSync(join(ROOT, 'public/data/index.json'), JSON.stringify({
  built: new Date().toISOString(), published: index.length, planned: canon.length, stories: index
}));
writeFileSync(join(ROOT, 'public/data/lexicon.json'), JSON.stringify(read('content/lexicon.json')));
// The shelf shows the whole collection, written or not — a parent should be able
// to see what is coming, and an honest empty shelf is worse than an honest plan.
writeFileSync(join(ROOT, 'public/data/canon.json'), JSON.stringify(read('content/canon.json').canon));
writeFileSync(join(ROOT, 'public/data/relations.json'), JSON.stringify(read('content/relations.json')));
// The pañcāṅga table — generated offline by scripts/panchanga.py, shipped whole
// so the picker never waits on an ephemeris and still works offline.
writeFileSync(join(ROOT, 'public/data/panchanga.json'), JSON.stringify(read('content/panchanga.json')));
console.log(`index: ${index.length} published of ${canon.length} planned`);
