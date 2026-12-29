import { describe, expect, it } from 'vitest';
import {
  commitHistory,
  createHistory,
  MAX_HISTORY_ENTRIES,
  redoHistory,
  undoHistory,
} from '../history';

describe('history undo/redo', () => {
  it('supports commit, undo, redo, and truncates future on new edit', () => {
    let h = createHistory(0);
    h = commitHistory(h, 1, { now: 100 });
    h = commitHistory(h, 2, { now: 1000 });
    expect(h.present).toBe(2);

    h = undoHistory(h);
    expect(h.present).toBe(1);
    h = redoHistory(h);
    expect(h.present).toBe(2);

    h = undoHistory(h);
    h = commitHistory(h, 99, { now: 2000 });
    expect(h.future).toHaveLength(0);
    expect(redoHistory(h).present).toBe(99);
  });

  it('coalesces rapid slider edits with the same key into one undo step', () => {
    let h = createHistory(0);
    h = commitHistory(h, 2, { coalesceKey: 'radius', now: 100 });
    h = commitHistory(h, 4, { coalesceKey: 'radius', now: 250 });
    h = commitHistory(h, 8, { coalesceKey: 'radius', now: 400 });
    expect(h.past).toEqual([0]);
    expect(h.present).toBe(8);

    // After coalesce window expires, creates a new entry.
    h = commitHistory(h, 12, { coalesceKey: 'radius', now: 2000 });
    expect(h.past).toEqual([0, 8]);
  });

  it('caps history stack size at MAX_HISTORY_ENTRIES', () => {
    let h = createHistory(0);
    for (let i = 1; i <= MAX_HISTORY_ENTRIES + 25; i++) {
      h = commitHistory(h, i, { now: i * 1000 });
    }
    expect(h.past).toHaveLength(MAX_HISTORY_ENTRIES);
    expect(h.present).toBe(MAX_HISTORY_ENTRIES + 25);
  });
});
