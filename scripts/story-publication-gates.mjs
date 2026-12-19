#!/usr/bin/env node
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { directStoryHref, publicLocaleHref } from './lib/locale-paths.mjs';

const root = new URL('..', import.meta.url).pathname;
const origin = 'https://sandhyakatha.com';
const live = process.argv.includes('--live');
const crawler = 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)';
const languageCodes = ['en', 'hi', 'ta'];
const read = path => JSON.parse(readFileSync(join(root, path), 'utf8'));

async function request(path, method = 'GET') {
  const url = new URL(path, origin);
  const response = await fetch(url, { method, redirect: 'error', signal: AbortSignal.timeout(15000),
    headers: { 'user-agent': crawler, 'cache-control': 'no-cache' } });
  assert.equal(response.status, 200, path);
  return response;
}

async function load(path) {
  if (live) return (await request(path)).text();
  const name = new URL(path, origin).pathname;
  return readFileSync(join(root, 'dist', name, name.endsWith('/') ? 'index.html' : ''), 'utf8');
}
const json = async path => JSON.parse(await load(path));

async function each(items, check) {
  let cursor = 0;
  const errors = [];
  await Promise.all(Array.from({ length: Math.min(12, items.length) }, async () => {
    while (cursor < items.length) {
      const item = items[cursor++];
      try { await check(item); } catch (error) { errors.push(error.message); }
    }
  }));
  assert.equal(errors.length, 0, errors.join('\n'));
}

const build = await json('/build-info.json');
if (process.env.EXPECTED_COMMIT)
  assert.equal(build.commit, process.env.EXPECTED_COMMIT, 'Expected build has not reached the site');

const canon = read('content/canon.json').canon.filter(story => story.status === 'published');
const expectedIds = canon.map(story => story.id).sort();
const [index, locales, direct] = await Promise.all([
  json('/data/index.json'), json('/data/locale-catalog.json'), json('/data/direct-stories.json')
]);

assert.deepEqual(index.stories.map(row => row.id).sort(), expectedIds, 'English catalog coverage');
for (const lang of ['ta', 'hi'])
  assert.deepEqual(locales.locales[lang + '-IN'].stories.map(row => row.id).sort(), expectedIds, lang + ' catalog coverage');
assert.deepEqual(Object.keys(direct.stories).sort(), canon.filter(row => row.gated).map(row => row.id).sort(), 'Parent-gated catalog coverage');

const pages = canon.flatMap(story => languageCodes.map(lang => {
  const path = story.gated ? directStoryHref(story.id, lang)
    : lang === 'en' ? `/s/${story.id}/` : publicLocaleHref(story.id, lang);
  return { ...story, lang, path };
}));
assert.equal(new Set(pages.map(page => page.path)).size, pages.length, 'An edition URL is used by multiple stories or languages');

const images = new Set();
await each(pages, async page => {
  const { id, lang, path, gated } = page;
  const absolute = origin + path;
  const card = lang === 'en' ? index.stories.find(row => row.id === id)
    : locales.locales[lang + '-IN'].stories.find(row => row.id === id);
  const dataPath = `/data/${lang === 'en' ? 's' : 'l/' + lang}/${id}.json`;
  const [html, runtime] = await Promise.all([load(path), json(dataPath)]);
  assert.ok(html.includes(`<html lang="${lang}"`), path + ' page language');
  assert.ok(html.includes(`<link rel="canonical" href="${absolute}">`), path + ' canonical URL');
  assert.ok(html.includes(`property="og:url" content="${absolute}"`), path + ' share URL');
  assert.match(html, /<meta property="og:title" content="[^"]+"/, path + ' share title');
  const image = html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
  assert.ok(image, path + ' share image');
  const imageUrl = new URL(image);
  assert.equal(imageUrl.origin, origin, path + ' share image origin');
  images.add(imageUrl.pathname + imageUrl.search);

  assert.equal(runtime.id, id, path + ' reader identity');
  assert.equal(runtime.title, card.title, path + ' reader title');
  assert.equal(Boolean(runtime.audience.gated), Boolean(gated), path + ' audience gate');
  assert.deepEqual(Object.keys(runtime.lengths), ['full'], path + ' reader renditions');
  assert.equal(runtime.lengths.full.minutes, 6, path + ' reader duration');
  const sourcePath = lang === 'en' ? `content/stories/${id}.json` : `content/locales/${lang}/${id}.json`;
  assert.deepEqual(runtime.lengths.full.blocks, read(sourcePath).lengths.full.blocks, path + ' exact approved text');
  if (lang === 'en') assert.deepEqual(card.minutes, { full: 6 }, path + ' English duration metadata');
  else {
    assert.equal(runtime.locale, lang + '-IN', path + ' reader language');
    assert.equal(runtime.publicPath, path, path + ' reader share target');
    assert.equal(card.publicPath, path, path + ' locale catalog share target');
    assert.deepEqual(card.renditionMinutes, { full: 6 }, path + ' locale duration metadata');
  }
  if (gated) {
    const entry = direct.stories[id][lang];
    assert.equal(entry.href, path, path + ' consent page');
    assert.equal(entry.runtimePath, dataPath + '?v=' + card.storyRevision, path + ' revisioned reader link');
    assert.ok(entry.careNote, path + ' parent care note');
    assert.match(html, /name="robots" content="noindex,nofollow"/, path + ' consent page indexing');
    assert.doesNotMatch(html, /data-rendition=/, path + ' narration embedded before consent');
  } else {
    assert.match(html, /<section[^>]*data-rendition="full"[^>]*data-minutes="6"/, path + ' Full visible without expansion');
    assert.deepEqual([...html.matchAll(/data-rendition="([^"]+)"/g)].map(match => match[1]), ['full'], path + ' public rendition markup');
    const share = html.match(/<section[^>]+data-story-share='([^']+)'[^>]*>[\s\S]*?<\/section>/);
    assert.ok(share, path + ' story sharing controls');
    assert.ok(share.index > html.indexOf('</h1>') && share.index < html.indexOf('data-rendition='),
      path + ' sharing must be visible above the narration');
    const entities = { '&amp;': '&', '&#39;': "'", '&quot;': '"', '&lt;': '<' };
    const decodeAttribute = value => value.replace(/&amp;|&#39;|&quot;|&lt;/g, entity => entities[entity]);
    const payload = JSON.parse(decodeAttribute(share[1]));
    assert.deepEqual(payload, { title: runtime.title, url: absolute }, path + ' native share payload');

    const whatsapp = share[0].match(/data-share-platform="whatsapp" href="([^"]+)"/)?.[1];
    const facebook = share[0].match(/data-share-platform="facebook" href="([^"]+)"/)?.[1];
    assert.ok(whatsapp && facebook, path + ' direct social links');
    const whatsAppUrl = new URL(decodeAttribute(whatsapp));
    assert.equal(whatsAppUrl.origin, 'https://wa.me', path + ' WhatsApp destination');
    assert.equal(whatsAppUrl.searchParams.get('text')?.split('\n').at(-1), absolute, path + ' WhatsApp story URL');
    const facebookUrl = new URL(decodeAttribute(facebook));
    assert.equal(facebookUrl.origin + facebookUrl.pathname, 'https://www.facebook.com/sharer/sharer.php',
      path + ' Facebook destination');
    assert.equal(facebookUrl.searchParams.get('u'), absolute, path + ' Facebook story URL');
    assert.ok(share[0].includes('data-story-share-copy') && share[0].includes('data-story-share-native'),
      path + ' copy and native share buttons');
    assert.ok(html.includes('<script src="/share.js" defer>'), path + ' story sharing script');
  }

  for (const alternate of pages.filter(other => other.id === id)) {
    assert.ok(html.includes(`hreflang="${alternate.lang}" href="${origin}${alternate.path}"`),
      path + ' alternate for ' + alternate.lang);
  }
});

await each([...images], async image => {
  if (live) {
    const response = await request(image, 'HEAD');
    assert.match(response.headers.get('content-type') ?? '', /^image\//, image + ' share asset');
  } else {
    assert.ok(existsSync(join(root, 'dist', new URL(image, origin).pathname)), image + ' share asset missing');
  }
});

console.log(JSON.stringify({
  build: build.commit,
  scope: live ? 'live' : 'local',
  stories: canon.length,
  editionUrls: pages.length,
  publicStoryPages: pages.filter(page => !page.gated).length,
  parentConsentPages: pages.filter(page => page.gated).length,
  fullOnlyReaderFiles: pages.length,
  shareAssets: images.size,
}));
