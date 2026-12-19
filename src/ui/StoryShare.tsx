import { useState } from 'react';
import type { AppLocale } from '../lib/app-locale';
import shareCopy from '../lib/story-share-copy.json';

/** Share only an editorial route, never the visitor's query string or family state. */
export default function StoryShare({ title, href, locale }: { title: string; href: string; locale: AppLocale }) {
  const copy = shareCopy[locale];
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const url = new URL(href, 'https://sandhyakatha.com');
  const text = `${title}\n${url.href}`;
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url.href);
      setState('copied');
    } catch { setState('failed'); }
  }
  async function share() {
    try { await navigator.share({ title, url: url.href }); }
    catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      await copyLink();
    }
  }
  return <section className="story-share" aria-label={copy.label}>
    <p className="story-share-label">{copy.label}</p>
    <div className="story-share-actions">
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer"><ShareIcon kind="whatsapp" />WhatsApp</a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url.href)}`} target="_blank" rel="noopener noreferrer">Facebook</a>
      <button type="button" onClick={() => void copyLink()}><ShareIcon kind="copy" />{copy.copy}</button>
      {typeof globalThis.navigator?.share === 'function' &&
        <button type="button" onClick={() => void share()}><ShareIcon kind="share" />{copy.more}</button>}
    </div>
    <p role="status">{state === 'copied' ? copy.copied : state === 'failed' ? copy.failed : ''}</p>
    {state === 'failed' && <input aria-label={copy.link} value={url.href} readOnly autoFocus onFocus={e => e.currentTarget.select()} />}
  </section>;
}

function ShareIcon({ kind }: { kind: 'whatsapp' | 'copy' | 'share' }) {
  return <svg className="shareicon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {kind === 'copy' ? <><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" /></>
      : kind === 'share' ? <><path d="M12 16V3m-5 5 5-5 5 5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></>
      : <><path d="M21 11.5a9 9 0 0 1-13.4 7.9L3 21l1.5-4.7A9 9 0 1 1 21 11.5Z" /><path d="m8 7 2 3-1 1c1 2 2 3 4 4l1-1 3 2c-1 3-4 2-7-1S6 9 8 7Z" /></>}
  </svg>;
}
