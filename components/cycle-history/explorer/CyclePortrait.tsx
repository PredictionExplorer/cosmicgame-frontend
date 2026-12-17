'use client';

import { useEffect, useEffectEvent, useMemo, useRef } from 'react';

import type { GestureInfo } from '@/services/api/types';
import { cn } from '@/lib/utils';

import { compose, paint } from './painting';

interface CyclePortraitProps {
  gestures: readonly GestureInfo[];
  endTime: number;
  cycle: number;
  elapsedSeconds?: number;
  address?: string;
  className?: string;
  activeIndex?: number;
  unfolded?: boolean;
  animate?: boolean;
}

/** One curve per gesture. The archive, wallet traces and explorer share the projection. */
export function CyclePortrait({
  gestures,
  endTime,
  cycle,
  elapsedSeconds,
  address,
  className,
  activeIndex,
  unfolded = false,
  animate = false,
}: CyclePortraitProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useMemo(() => compose(gestures, endTime, cycle), [gestures, endTime, cycle]);
  const previousMode = useRef(false);

  const onResize = useEffectEvent((el: HTMLCanvasElement) => {
    paint(el, scene, {
      address,
      elapsed: elapsedSeconds,
      index: activeIndex,
      unfold: Number(unfolded),
    });
  });
  useEffect(() => {
    const el = canvas.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    let width = el.clientWidth,
      height = el.clientHeight;
    const observer = new ResizeObserver(() => {
      if (width === el.clientWidth && height === el.clientHeight) return;
      width = el.clientWidth;
      height = el.clientHeight;
      onResize(el);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const render = (unfold = Number(unfolded)) =>
      paint(el, scene, {
        address,
        elapsed: elapsedSeconds,
        index: activeIndex,
        unfold,
      });
    let frame = 0;
    const previous = previousMode.current;
    previousMode.current = unfolded;
    if (animate && previous !== unfolded) {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / 620));
        const progress = t * t * (3 - 2 * t);
        render(unfolded ? progress : 1 - progress);
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    } else render();
    return () => cancelAnimationFrame(frame);
  }, [scene, elapsedSeconds, address, activeIndex, unfolded, animate]);

  return (
    <canvas
      ref={canvas}
      aria-hidden="true"
      className={cn('block aspect-square w-full', className)}
    />
  );
}
