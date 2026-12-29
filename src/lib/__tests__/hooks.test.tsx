import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useTokenState } from '../../hooks/useTokenState';

describe('useTokenState', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
  });

  it('applies radius preset changes even when linked is true', () => {
    const { result } = renderHook(() => useTokenState());
    expect(result.current.state.shape.radius.md).toBe(8);

    act(() => result.current.setRadius({ md: 0, full: 0, linked: true }));
    expect(result.current.state.shape.radius).toEqual({ sm: 0, md: 0, lg: 0, full: 0, linked: true });

    act(() => result.current.setRadius({ md: 22, full: 9999, linked: true }));
    expect(result.current.state.shape.radius.md).toBe(22);
    expect(result.current.state.shape.radius.full).toBe(9999);
    expect(result.current.state.shape.radius.linked).toBe(true);
  });

  it('preserves full: 0 when dragging md slider while linked', () => {
    const { result } = renderHook(() => useTokenState());
    act(() => result.current.setRadius({ full: 0 }));
    act(() => result.current.setRadius({ md: 12 }, 'radius-md'));
    expect(result.current.state.shape.radius.md).toBe(12);
    expect(result.current.state.shape.radius.full).toBe(0);
  });

  it('does not wipe redo stack on no-op actions', () => {
    const { result } = renderHook(() => useTokenState());
    act(() => result.current.setMode('dark'));
    act(() => result.current.undo());
    expect(result.current.canRedo).toBe(true);

    // Repeating same preset/mode/shape value must be a no-op.
    act(() => result.current.applyPreset('editorial-paper'));
    act(() => result.current.setMode('light'));
    act(() => result.current.setShape({ borderStyle: 'hairline' }));
    act(() => result.current.setExportOptions({ cssPrefix: '123' }));
    expect(result.current.canRedo).toBe(true);
  });

  it('clears URL hash after hydrating so subsequent edits persist safely', () => {
    const encoded = '#s=eyJuYW1lIjoiU2hhcmVkIFN5c3RlbSIsIm1vZGUiOiJkYXJrIn0';
    window.history.replaceState(null, '', `/${encoded}`);
    const { result } = renderHook(() => useTokenState());
    expect(result.current.state.name).toBe('Shared System');
    expect(result.current.state.mode).toBe('dark');
    expect(window.location.hash).toBe('');
  });

  it('syncs accents to opposite mode without mutating unrelated text tokens', () => {
    const { result } = renderHook(() => useTokenState());
    const darkTextBefore = result.current.state.palettes.dark.text;
    const darkMutedBefore = result.current.state.palettes.dark.textMuted;
    const darkDangerBefore = result.current.state.palettes.dark.danger;

    act(() => result.current.setColor('primary', '#1d4ed8'));
    act(() => result.current.syncAccentsToOtherMode());

    expect(result.current.state.palettes.dark.text).toBe(darkTextBefore);
    expect(result.current.state.palettes.dark.textMuted).toBe(darkMutedBefore);
    expect(result.current.state.palettes.dark.danger).toBe(darkDangerBefore);
  });
});
