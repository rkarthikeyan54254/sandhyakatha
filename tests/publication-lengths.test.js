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
