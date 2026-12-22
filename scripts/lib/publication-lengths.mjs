// A Full-only release is opt-in. Never silently lose an expected rendition.
export function publicationLengthError({ fullOnly, lengths }) {
  if (!lengths?.full) return 'publication requires a Full telling';
  if (fullOnly === true) {
    if (lengths.short) return 'Full-only stories cannot include a short telling';
  } else if (!lengths.short) {
    return 'missing short telling for a dual-length release';
  }
}
