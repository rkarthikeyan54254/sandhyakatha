import { readFileSync } from 'node:fs';

const labels = JSON.parse(readFileSync(new URL('../../src/lib/story-share-copy.json', import.meta.url), 'utf8'));
const esc = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

export function renderStoryShare({ title, url, locale = 'en', text = title }) {
  const copy = labels[locale];
  const whatsapp = 'https://wa.me/?text=' + encodeURIComponent(text + '\n' + url);
  const facebook = 'https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url);
  const payload = esc(JSON.stringify({ title, url }));
  return `<section class="story-share" aria-label="${esc(copy.label)}" data-story-share='${payload}' data-copied="${esc(copy.copied)}" data-copy-failed="${esc(copy.failed)}">
  <p class="story-share-label">${esc(copy.label)}</p>
  <div class="story-share-actions">
    <a data-share-platform="whatsapp" href="${esc(whatsapp)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>
    <a data-share-platform="facebook" href="${esc(facebook)}" target="_blank" rel="noopener noreferrer">Facebook</a>
    <button type="button" data-story-share-copy hidden>${esc(copy.copy)}</button>
    <button type="button" data-story-share-native hidden>${esc(copy.more)}</button>
  </div>
  <p role="status"></p>
  <input data-story-share-link aria-label="${esc(copy.link)}" type="text" value="${esc(url)}" readonly hidden>
</section>`;
}
