import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

export const tracks = JSON.parse(readFileSync(new URL('../../src/narration.json', import.meta.url)));
export function narration(id, lang) {
  const track = tracks.find(t => t.id === id && t.lang === lang);
  if (!track) return '';
  return `<story-audio lang="${lang}" data-src="${track.src}" data-seconds="${track.seconds}"></story-audio><script type="module" src="/story-audio.js"></script>`;
}

export function digest(data) {
  return createHash('sha256').update(data).digest('hex');
}

export function scriptDigest(story) {
  const lines = story.lengths.full.blocks.filter(b => b.t !== 'aside').map(b =>
    b.t === 'beat' ? null : b.text.replace(/«([^»]+)»/g, (_, key) => story.displayNames?.[key] ?? key).replaceAll('_', ''));
  return digest(JSON.stringify([story.title, ...lines]));
}
