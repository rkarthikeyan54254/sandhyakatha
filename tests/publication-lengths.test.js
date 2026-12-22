import { test, expect } from 'vitest';
import { publicationLengthError } from '../scripts/lib/publication-lengths.mjs';

test('Full only requires explicit selection and exactly the Full telling', () => {
  const full = {}, short = {};
  expect(publicationLengthError({ fullOnly: true, lengths: { full } })).toBeUndefined();
  expect(publicationLengthError({ lengths: { full, short } })).toBeUndefined();
  expect(publicationLengthError({ lengths: { full } })).toMatch(/missing short/);
  expect(publicationLengthError({ fullOnly: true, lengths: { full, short } })).toMatch(/cannot include/);
  for (const lengths of [{}, { short }, undefined])
    expect(publicationLengthError({ fullOnly: true, lengths })).toMatch(/requires a Full/);
});

import { resolveSocialEdition } from '../scripts/lib/social-edition.mjs';

test.each(['en', 'ta-IN', 'hi-IN'])('Full-only selectors resolve reviewed paragraphs in %s', locale => {
  for (const id of ['andal-tiruppavai', 'vyaghrapada-tiger-feet']) {
    const edition = resolveSocialEdition({ root: process.cwd(), id, locale });
    expect(Object.keys((edition.localeDoc ?? edition.story).lengths)).toEqual(['full']);
    expect(edition.bodies.length).toBeGreaterThanOrEqual(3);
    for (const body of edition.bodies) expect(body.text.trim()).toBeTruthy();
  }
});
