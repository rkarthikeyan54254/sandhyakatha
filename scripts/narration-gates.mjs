import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tracks, narration, scriptDigest, digest } from './lib/narration.mjs';

const read = path => readFileSync('dist/' + path, 'utf8');
const ids = JSON.parse(read('data/index.json')).stories;
const seen = new Set();
for (const {id, gated} of ids) {
  for (const lang of ['en', 'hi', 'ta']) {
    const path = lang === 'en' ? 's' : 'l/' + lang;
    const story = JSON.parse(read(`data/${path}/${id}.json`));
    assert.deepEqual(Object.keys(story.lengths), ['full'], id + '/' + lang);
    const track = tracks.find(t => t.id === id && t.lang === lang);
    if (track) {
      assert(!gated, 'Parent-gated audio needs a separate access review');
      assert.equal(track.script, scriptDigest(story), 'Stale narration for ' + track.src);
      assert.equal(track.src, `/media/narration/${id}/${lang}-full-${digest(readFileSync('dist'+track.src)).slice(0,12)}.mp3`);
      assert(track.seconds > 0);
      seen.add(track);
    }
    if (gated) continue;
    const html = read(`s/${id}/${lang === 'en' ? '' : lang + '/'}index.html`);
    assert.equal(html.match(/<story-audio /g)?.length ?? 0, track ? 1 : 0);
    if (track) assert(html.includes(narration(id,lang)));
    assert(!html.includes('data-rendition="short"'));
  }
}
assert.equal(seen.size, tracks.length);
assert(read('index.html').includes('/story-audio.js'));
console.log(ids.length * 3, 'Full-only editions checked,', seen.size, 'narrations verified');
