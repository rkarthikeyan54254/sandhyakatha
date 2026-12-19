#!/usr/bin/env node
import { releaseRenditionParityErrors } from './lib/release-rendition-parity.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { directStoryHref, localeLanguage, publicLocaleHref } from './lib/locale-paths.mjs';
import { runtimeLocaleEditions } from './lib/runtime-locale-editions.mjs';

const ROOT = new URL('..', import.meta.url).pathname;
const read = rel => JSON.parse(readFileSync(join(ROOT, rel), 'utf8'));
const errors = [];
const fail = message => errors.push(message);

const cfg = read('content/locale-public.json');
const catalogPath = join(ROOT, 'public/data/locale-catalog.json');
if (!existsSync(catalogPath)) fail('public/data/locale-catalog.json missing');
const catalog = existsSync(catalogPath) ? read('public/data/locale-catalog.json') : { locales:{} };

if (catalog.schemaVersion !== '1.0') fail('runtime locale catalog schemaVersion must be 1.0');

const expected = new Set(runtimeLocaleEditions(ROOT, cfg).map(row => `${row.locale}/${row.storyId}`));
const actual = new Set();

for (const [locale, entry] of Object.entries(catalog.locales ?? {})) {
  const lang = localeLanguage(locale);
  if (entry.language !== lang) fail(`${locale}: runtime language mismatch`);
  for (const story of entry.stories ?? []) {
    const key = `${locale}/${story.id}`;
    actual.add(key);
    const path = join(ROOT, 'public/data/l', lang, `${story.id}.json`);
    if (!existsSync(path)) {
      fail(`${key}: runtime locale story JSON missing`);
      continue;
    }
    const text = readFileSync(path, 'utf8');
    const doc = JSON.parse(text);
    const revision = createHash('sha256').update(text).digest('hex').slice(0,12);
    if (story.storyRevision !== revision)
      fail(`${key}: storyRevision does not match runtime JSON`);
    if (doc.id !== story.id || doc.locale !== locale || doc.language !== lang)
      fail(`${key}: runtime story identity mismatch`);
    const route = doc.audience?.gated ? directStoryHref(story.id,lang) : publicLocaleHref(story.id,locale);
    if (doc.publicPath !== route || story.publicPath !== route)
      fail(`${key}: runtime publicPath mismatch`);
    if (doc.title !== story.title || doc.tease !== story.tease)
      fail(`${key}: runtime card/story locale text mismatch`);
    const source = read(`content/stories/${story.id}.json`);
    if (Boolean(doc.audience?.gated) !== Boolean(source.audience?.gated))
      fail(`${key}: runtime audience gate differs from canonical story`);
    const edition = read(`content/locales/${lang}/${story.id}.json`);
    for (const error of releaseRenditionParityErrors(ROOT, source, edition)) fail(`${key}: ${error}`);
    const reviewedFull = edition.lengths?.full;
    const full = doc.lengths?.full;
    if (Object.keys(doc.lengths ?? {}).join(',') !== 'full' || !full || !reviewedFull) {
      fail(`${key}: runtime must contain only an approved Full`);
      continue;
    }
    if (JSON.stringify(full.blocks) !== JSON.stringify(reviewedFull.blocks))
      fail(`${key}: runtime Full differs from reviewed text`);
    if (!Number.isInteger(full.measuredSeconds) || full.measuredSeconds !== reviewedFull.measuredSeconds ||
        full.minutes !== 6 || full.minutes !== Math.round(full.measuredSeconds / 60) ||
        full.minutes !== source.lengths?.full?.minutes)
      fail(`${key}: runtime Full timing does not match reviewed and canonical duration`);
    if (JSON.stringify(story.renditionMinutes) !== JSON.stringify({full:full.minutes}) || story.minutes !== full.minutes)
      fail(`${key}: catalog must list only the Full duration`);
    if (!doc.displayNames || typeof doc.displayNames !== 'object')
      fail(`${key}: localized display-name map missing`);
  }
}

for (const key of expected) if (!actual.has(key)) fail(`${key}: missing from runtime locale catalog`);
for (const key of actual) if (!expected.has(key)) fail(`${key}: non-eligible locale leaked into runtime catalog`);

if (errors.length) {
  for (const error of errors) console.error(`ERROR runtime locale gate: ${error}`);
  process.exit(1);
}
console.log(`runtime locale gates: PASS — ${actual.size} approved/locked public edition(s); exact approved Full only; sealed legacy gaps tracked separately; canonical story ids preserved`);
