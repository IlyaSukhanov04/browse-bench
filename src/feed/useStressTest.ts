import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { randomShelfSlot, randomTargetSlot, type FeedLayout } from '../core/layout';
import {
  exposureOf,
  judgeTap,
  scrollOffset,
  SPEEDS,
  type Attempt,
  type Exposure,
  type Speed,
} from '../core/scroll';

export type Phase = 'idle' | 'ready' | 'running' | 'done';

export interface Run {
  seed: number;
  slot: number;
  blind: boolean;
}

export interface Result extends Attempt {
  window: Exposure;
  tap: number | null;
  /** Length of the run in seconds, for drawing it to scale. */
  total: number;
}

const LEAD_IN = 900;
/** Keep scrolling this long after the card has gone, so a miss is a fair miss. */
const TAIL = 0.9;

interface Input {
  layout: FeedLayout;
  scrollRef: RefObject<HTMLDivElement | null>;
}

export function useStressTest({ layout, scrollRef }: Input) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [run, setRun] = useState<Run | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [speed, setSpeed] = useState<Speed>('medium');
  const progressRef = useRef<HTMLDivElement>(null);
  const finishRef = useRef<((tapped: boolean) => void) | null>(null);

  const start = useCallback(
    (blind: boolean) => {
      const seed = Math.floor(Math.random() * 2 ** 31);
      const count = layout.boxes.length;
      const tall = scrollRef.current?.clientHeight ?? Infinity;
      const inView = layout.boxes.filter((b) => b.slot % layout.columns === 0 && b.y + b.imageH <= tall).length;
      const slot =
        layout.axis === 'x' ? randomShelfSlot(layout.columns, seed, inView) : randomTargetSlot(count, seed);
      setRun({ seed, slot, blind });
      setResult(null);
      setPhase('ready');
    },
    [layout, scrollRef],
  );

  /** Forget the current run and put the card back in its resting place. */
  const reset = useCallback(() => {
    setRun(null);
    setResult(null);
    setPhase('idle');
    scrollRef.current?.scrollTo({ top: 0, left: 0 });
  }, [scrollRef]);

  useEffect(() => {
    if (phase !== 'ready') return;
    scrollRef.current?.scrollTo({ top: 0, left: 0 });
    const timer = setTimeout(() => setPhase('running'), LEAD_IN);
    return () => clearTimeout(timer);
  }, [phase, scrollRef]);

  useEffect(() => {
    const el = scrollRef.current;
    if (phase !== 'running' || !run || !el) return;
    const horizontal = layout.axis === 'x';
    const viewport = horizontal ? el.clientWidth : el.clientHeight;
    const max = Math.max(0, (horizontal ? layout.width : layout.height) - viewport);
    const box = layout.boxes[run.slot];
    const pace = SPEEDS[speed];
    const window = exposureOf(
      horizontal ? box.x : box.y,
      horizontal ? box.w : box.imageH,
      viewport,
      pace,
      max,
    );
    const total = window.leave + TAIL;
    const began = performance.now();
    let frame = 0;

    const finish = (tapped: boolean) => {
      // A tap and the end of the run can land together. Only the first one counts.
      if (finishRef.current !== finish) return;
      cancelAnimationFrame(frame);
      finishRef.current = null;
      const tap = tapped ? (performance.now() - began) / 1000 : null;
      const attempt = judgeTap(tap, window);
      setResult({ ...attempt, window, tap, total });
      if (run.blind) setAttempts((list) => [...list, attempt]);
      setPhase('done');
    };
    finishRef.current = finish;

    const tick = () => {
      const t = (performance.now() - began) / 1000;
      const offset = Math.min(max, scrollOffset(t, pace));
      if (horizontal) el.scrollLeft = offset;
      else el.scrollTop = offset;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${Math.min(1, t / total)})`;
      if (t >= total) finish(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      finishRef.current = null;
    };
  }, [phase, run, layout, speed, scrollRef]);

  // Show where the card was once the run is over.
  useEffect(() => {
    const el = scrollRef.current;
    if (phase !== 'done' || !run || !el) return;
    const box = layout.boxes[run.slot];
    if (!box) return;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({
      left: box.x + box.w / 2 - el.clientWidth / 2,
      top: box.y + box.h / 2 - el.clientHeight / 2,
      behavior: calm ? 'auto' : 'smooth',
    });
  }, [phase, run, layout, scrollRef]);

  const tap = useCallback(() => finishRef.current?.(true), []);

  useEffect(() => {
    if (phase !== 'running') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return;
      e.preventDefault();
      tap();
    };
    addEventListener('keydown', onKey, { capture: true });
    return () => removeEventListener('keydown', onKey, { capture: true });
  }, [phase, tap]);

  return {
    phase,
    run,
    result,
    attempts,
    speed,
    setSpeed,
    start,
    reset,
    tap,
    clear: () => setAttempts([]),
    progressRef,
  };
}

export type StressTest = ReturnType<typeof useStressTest>;
