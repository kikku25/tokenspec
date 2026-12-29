import { describe, expect, it } from 'vitest';
import { createDefaultState } from '../../data/presets';
import { decodeStateFromHash, encodeStateToHash } from '../storage';

describe('storage & URL hash serialization', () => {
  it('round-trips full state including Unicode names via base64url hash', () => {
    const state = createDefaultState();
    state.name = 'Nordic Café — 東京';
    state.mode = 'dark';
    state.shape.radius.md = 12;
    state.exportOptions.cssPrefix = 'nc';

    const hash = encodeStateToHash(state);
    expect(hash.startsWith('#s=')).toBe(true);
    const decoded = decodeStateFromHash(hash);
    expect(decoded).not.toBeNull();
    expect(decoded?.name).toBe('Nordic Café — 東京');
    expect(decoded?.mode).toBe('dark');
    expect(decoded?.shape.radius.md).toBe(12);
    expect(decoded?.exportOptions.cssPrefix).toBe('nc');
  });

  it('returns null for malformed, empty, or oversized hashes', () => {
    expect(decodeStateFromHash('')).toBeNull();
    expect(decodeStateFromHash('#other=123')).toBeNull();
    expect(decodeStateFromHash('#s=%%%notbase64%%%')).toBeNull();
    expect(decodeStateFromHash(`#s=${'a'.repeat(20000)}`)).toBeNull();
  });
});
