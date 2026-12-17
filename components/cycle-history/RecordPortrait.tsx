'use client';

import { useHistoricalGestures } from '@/hooks/useHistoricalGestures';
import { OrbitMark } from '@/components/ui/orbit-mark';
import type { RoundInfo } from '@/services/api/types';

import { CyclePortrait } from './explorer/CyclePortrait';

export function RecordPortrait({ cycle }: { cycle: RoundInfo }) {
  const read = useHistoricalGestures(cycle);
  return read.data?.length ? (
    <CyclePortrait
      gestures={read.data}
      cycle={cycle.RoundNum}
      endTime={cycle.TimeStamp}
      className="block aspect-square w-full"
    />
  ) : (
    <div className="grid aspect-square w-full place-items-center text-subtle" aria-hidden>
      <OrbitMark className="w-2/5" />
    </div>
  );
}
