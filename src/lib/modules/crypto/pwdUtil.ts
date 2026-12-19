export async function generatePassword(groupSize = 6, groupCount = 3) {
  const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz123456789';
  const ALPHABET_LEN = ALPHABET.length;

  const TOTAL = groupSize * groupCount; // 18 chars

  // Largest multiple of 59 that fits in a byte (0–255): 59 * 4 = 236
  // Reject bytes >= 236 to avoid modulo bias
  const REJECTION_THRESHOLD = Math.floor(256 / ALPHABET_LEN) * ALPHABET_LEN; // 236

  // Allocate a large buffer upfront — one single getRandomValues call.
  // With a rejection rate of (256-236)/256 ≈ 7.8%, and 18 chars needed,
  // 64 bytes gives us ~59 usable bytes on average — comfortably enough.
  // In the extreme unlikely case we run out, we top up once.
  const BUFFER_SIZE = 64;
  let buffer = crypto.getRandomValues(new Uint8Array(BUFFER_SIZE));
  let pos = 0;

  const chars = [];
  while (chars.length < TOTAL) {
    // Top up buffer in one call if we've exhausted it
    if (pos >= buffer.length) {
      buffer = crypto.getRandomValues(new Uint8Array(BUFFER_SIZE));
      pos = 0;
    }
    const byte = buffer[pos++];
    if (byte < REJECTION_THRESHOLD) {
      chars.push(ALPHABET[byte % ALPHABET_LEN]);
    }
  }

  const groups = [];
  for (let i = 0; i < groupCount; i++) {
    groups.push(chars.slice(i * groupSize, (i + 1) * groupSize).join(''));
  }
  return groups.join('-');
}
