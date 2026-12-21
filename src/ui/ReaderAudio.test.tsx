import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import type { Story } from '../lib/types';
import type { AppLocale } from '../lib/app-locale';
import Reader from './Reader';

function render(id: string, locale: AppLocale) {
  const story = {
    id, title: 'Test', source: {work: 'Test', locus: '1'}, audience: {},
    lengths: {full: {minutes: 6, blocks: [{t: 'p', text: 'A story.'}]}},
    close: {question: 'What happened?', seed: 'Think back.'}
  } as unknown as Story;
  const onHeard = vi.fn();
  const html = renderToStaticMarkup(<Reader story={story} locale={locale} lex={{}} next={null}
    hasProfile={false} readOnly onBack={vi.fn()} onHeard={onHeard} onRead={vi.fn()} onPersonalize={vi.fn()} />);
  expect(onHeard).not.toHaveBeenCalled();
  return html;
}

it.each(['en', 'hi-IN', 'ta-IN'] as const)('pairs the Full player with the %s reader', locale => {
  const html = render('hanuman-tail', locale);
  expect(html).toContain('<story-audio lang="' + locale.slice(0,2) + '"');
  expect(html).toContain('/media/narration/hanuman-tail/' + locale.slice(0,2) + '-full-');
  expect(html.indexOf('<story-audio')).toBeLessThan(html.indexOf('class="prose"'));
});

it('does not offer a player without a matching recording', () => {
  expect(render('unrecorded', 'en')).not.toContain('story-audio');
});
