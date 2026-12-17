import type { GestureInfo, RoundInfo } from '@/services/api/types';

export interface EnduranceRecord {
  gesture: GestureInfo;
  index: number;
  /** Last Signer interval for this individual gesture, in seconds. */
  hold: number;
  /** Reign boundaries as used for elapsed-time arithmetic by the contract. */
  from: number;
  to: number;
  duration: number;
  /** First second this reign beats the prior Chrono record, if it does. */
  cross?: number;
}

export interface CycleTimeline {
  gestures: readonly GestureInfo[];
  start: number;
  end: number;
  last: GestureInfo;
  finalCst?: GestureInfo;
  records: readonly EnduranceRecord[];
  endurance: EnduranceRecord;
  chrono: EnduranceRecord & { cross: number };
  counts: Map<string, number>;
}

export function holdAt(gestures: readonly GestureInfo[], index: number, end: number) {
  return (gestures[index + 1]?.TimeStamp ?? end) - gestures[index]!.TimeStamp;
}

/**
 * Input is complete, ascending, validated history. Every gesture starts a new
 * hold, even if its address repeats. Mirrors BidStatisticsV2 and feedSystemEvents:
 * the previous champion retains a tie, but the numerical reign starts at the
 * equality boundary. Record identity is the gesture, never just its address.
 */
export function buildTimeline(gestures: readonly GestureInfo[], endTime: number): CycleTimeline {
  if (!gestures.length) throw new Error('Missing gesture history');
  const counts = new Map<string, number>();
  const records: EnduranceRecord[] = [];
  let finalCst: GestureInfo | undefined;
  for (const [index, gesture] of gestures.entries()) {
    const address = gesture.BidderAddr.toLowerCase();
    counts.set(address, (counts.get(address) ?? 0) + 1);
    if (gesture.GestureType === 2) finalCst = gesture;
    const hold = holdAt(gestures, index, endTime);
    const previous = records.at(-1);
    if (previous && hold <= previous.hold) continue;
    const from = gesture.TimeStamp + (previous?.hold ?? 0);
    if (previous) {
      previous.to = from;
      previous.duration = from - previous.from;
    }
    records.push({ gesture, index, hold, from, to: endTime, duration: endTime - from });
  }

  // The first gesture establishes both initial records even at zero seconds.
  const first = records[0]!;
  let chrono = { ...first, cross: first.from };
  first.cross = first.from;
  for (const record of records) {
    if (record.duration > chrono.duration) {
      record.cross = record.from + chrono.duration + 1;
      chrono = { ...record, cross: record.cross };
    }
  }
  return {
    gestures,
    counts,
    records,
    start: gestures[0]!.TimeStamp,
    end: endTime,
    last: gestures.at(-1)!,
    finalCst,
    endurance: records.at(-1)!,
    chrono,
  };
}

const validTime = (value: number) => Number.isSafeInteger(value) && value > 0;
const present = (value: string | undefined) => Boolean(value && !/^0x0{40}$/i.test(value));

/** Reject partial or contradictory history without replacing any confirmed allocations. */
export function validateHistory(cycle: RoundInfo, rows: readonly GestureInfo[]): GestureInfo[] {
  const total = cycle.RoundStats.TotalBids;
  if (!validTime(cycle.TimeStamp) || !rows.length || rows.length !== total) {
    throw new Error('Incomplete cycle history');
  }
  const ordered = [...rows].sort(
    (a, b) =>
      a.TimeStamp - b.TimeStamp ||
      (a.BidPosition != null && b.BidPosition != null
        ? a.BidPosition - b.BidPosition
        : a.EvtLogId - b.EvtLogId),
  );
  const ids = new Set<number>();
  for (const [index, row] of ordered.entries()) {
    if (
      row.RoundNum !== cycle.RoundNum ||
      !validTime(row.TimeStamp) ||
      row.TimeStamp > cycle.TimeStamp ||
      !Number.isSafeInteger(row.EvtLogId) ||
      row.EvtLogId < 1 ||
      ids.has(row.EvtLogId) ||
      (row.BidPosition != null && row.BidPosition !== index + 1) ||
      !/^0x[0-9a-f]{40}$/i.test(row.BidderAddr) ||
      !present(row.BidderAddr)
    ) {
      throw new Error('Invalid gesture sequence');
    }
    ids.add(row.EvtLogId);
  }
  const { chrono, endurance, finalCst } = buildTimeline(ordered, cycle.TimeStamp);
  const stats = cycle.RoundStats;
  // Older records omit durations, and archive summaries may omit the CST field.
  if (
    (present(cycle.ChronoWarriorAddr) &&
      chrono.gesture.BidderAddr.toLowerCase() !== cycle.ChronoWarriorAddr.toLowerCase()) ||
    (present(cycle.EnduranceWinnerAddr) &&
      endurance.gesture.BidderAddr.toLowerCase() !== cycle.EnduranceWinnerAddr.toLowerCase()) ||
    (present(cycle.LastCstBidderAddr) &&
      finalCst?.BidderAddr.toLowerCase() !== cycle.LastCstBidderAddr.toLowerCase()) ||
    (stats.ChronoWarriorDuration != null && stats.ChronoWarriorDuration !== chrono.duration) ||
    (stats.EnduranceChampionDuration != null && stats.EnduranceChampionDuration !== endurance.hold)
  ) {
    throw new Error('Cycle history disagrees with finalized records');
  }
  return ordered;
}

export interface ReplayCursor {
  index: number;
  time: number;
}

/** A clock instant resolves to the last gesture in that second. Stepping by index
 * instead lets the visitor inspect each individual same-second event. */
export function cursorAt(model: CycleTimeline, timestamp: number): ReplayCursor {
  const time = Math.max(model.start, Math.min(model.end, Math.floor(timestamp)));
  let low = 0;
  let high = model.gestures.length;
  while (low + 1 < high) {
    const mid = Math.floor((low + high) / 2);
    if (model.gestures[mid]!.TimeStamp <= time) low = mid;
    else high = mid;
  }
  return { index: low, time };
}

export function standingsAt({ records, gestures }: CycleTimeline, { index, time }: ReplayCursor) {
  const endurance = records.findLast((r) => r.index <= index && (r.index === 0 || r.from < time))!;
  const chrono = records.findLast((r) => r.index <= index && r.cross != null && r.cross <= time)!;
  return [
    { index, seconds: time - gestures[index]!.TimeStamp },
    {
      index: endurance.index,
      seconds: Math.min(endurance.hold, time - endurance.gesture.TimeStamp),
    },
    { index: chrono.index, seconds: Math.min(time, chrono.to) - chrono.from },
  ];
}
