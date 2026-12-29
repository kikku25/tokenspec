import { useCallback, useEffect, useRef, useState } from 'react';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'neutral' | 'success' | 'warning';
}

export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timerRef = useRef<number | null>(null);
  const idRef = useRef(0);
  const remainingRef = useRef(2800);
  const startedAtRef = useRef(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismiss = useCallback(() => {
    clearTimer();
    setToast(null);
  }, [clearTimer]);

  const startTimer = useCallback((durationMs: number) => {
    clearTimer();
    remainingRef.current = durationMs;
    startedAtRef.current = Date.now();
    timerRef.current = window.setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, durationMs);
  }, [clearTimer]);

  const pause = useCallback(() => {
    if (timerRef.current === null) return;
    const elapsed = Date.now() - startedAtRef.current;
    remainingRef.current = Math.max(800, remainingRef.current - elapsed);
    clearTimer();
  }, [clearTimer]);

  const resume = useCallback(() => {
    if (!toast || timerRef.current !== null) return;
    startTimer(remainingRef.current);
  }, [toast, startTimer]);

  const show = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'neutral', durationMs = 2800) => {
      idRef.current += 1;
      setToast({ id: idRef.current, text, tone });
      startTimer(durationMs);
    },
    [startTimer],
  );

  useEffect(() => clearTimer, [clearTimer]);

  return { toast, show, dismiss, pause, resume };
}
