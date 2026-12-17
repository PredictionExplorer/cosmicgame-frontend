import { deriveFeedSystemEvents } from '@/components/home/deck/feedSystemEvents';
import type { GestureInfo, RoundInfo } from '@/services/api/types';

import { buildTimeline, cursorAt, holdAt, standingsAt, validateHistory } from '../timeline';

const A = '0x' + 'a'.repeat(40);
const B = '0x' + 'b'.repeat(40);
const start = 10_000;
function event(id: number, offset: number, address = A) {
  return {
    TimeStamp: start + offset,
    RoundNum: 0,
    EvtLogId: id,
    BidPosition: id,
    BidderAddr: address,
    GestureType: 0,
    PrizeTime: start + 200,
  } as GestureInfo;
}

// The short histories below are the same scenarios exercised by the contracts'
// CosmicSignatureGame-All-Versions-BidStatistics and EnduranceChrono suites.
describe('historical timing', () => {
  it('scores the sole gesture on both tracks through actual finalization, even past zero', () => {
    const model = buildTimeline([event(1, 0)], start + 400);
    expect(model.endurance.hold).toBe(400);
    expect(model.chrono).toMatchObject({ index: 0, duration: 400, cross: start });
    expect(model.finalCst).toBeUndefined();
    expect(standingsAt(model, cursorAt(model, start + 300)).map((x) => x.seconds)).toEqual([
      300, 300, 300,
    ]);
  });

  it('credits two distinct gestures to the same address without merging their reigns', () => {
    const gestures = [
      event(1, 0),
      { ...event(2, 100, B), GestureType: 2 },
      event(3, 201, '0x' + 'A'.repeat(40)),
    ];
    const model = buildTimeline(gestures, start + 452);
    expect(model.chrono).toMatchObject({ index: 0, duration: 200 });
    expect(model.endurance).toMatchObject({ index: 2, hold: 251 });
    expect(model.finalCst).toBe(gestures[1]);
    expect(model.counts.get(A)).toBe(2);
  });

  it('retains ties, measures from equality and records the threshold on the following second', () => {
    const rows = [event(1, 0), event(2, 100, B)];
    expect(buildTimeline(rows, start + 400).chrono.index).toBe(0);
    const model = buildTimeline(rows, start + 401);
    expect(model.chrono).toMatchObject({ index: 1, hold: 301, duration: 201, cross: start + 401 });
    const at = (offset: number) => standingsAt(model, cursorAt(model, start + offset));
    expect(at(200)[1]).toMatchObject({ index: 0, seconds: 100 });
    expect(at(201)[1]).toMatchObject({ index: 1, seconds: 101 });
    expect(at(400)[2]).toMatchObject({ index: 0, seconds: 200 });
    expect(at(401)[2]).toMatchObject({ index: 1, seconds: 201 });
  });

  it('keeps zero-duration opening and closing events available by index', () => {
    const rows = [event(1, 0), event(2, 0, B), event(3, 1000)];
    const model = buildTimeline(rows, start + 1000);
    expect(cursorAt(model, start)).toEqual({ index: 1, time: start });
    expect(standingsAt(model, { index: 0, time: start }).every((row) => row.index === 0)).toBe(
      true,
    );
    expect(standingsAt(model, cursorAt(model, start)).map((r) => r.index)).toEqual([1, 0, 0]);
    expect(standingsAt(model, cursorAt(model, start + 1000)).map((r) => r.index)).toEqual([
      2, 1, 1,
    ]);
    expect(holdAt(rows, 2, model.end)).toBe(0);
    expect(model.endurance.hold).toBe(1000);
  });

  it('matches the feed at every record threshold and a prefix replay at each second', () => {
    const gestures = [0, 0, 5, 11, 12, 20, 32, 34, 39, 65, 100].map((at, i) =>
      event(i + 1, at, i % 2 ? A : B),
    );
    const model = buildTimeline(gestures, start + 180);
    const events = deriveFeedSystemEvents({ gestures, cycleNumber: 0, finalizedAtTs: model.end });
    const byKind = (kind: string) => events.filter((e) => e.kind === kind).map((e) => e.timestamp);
    expect(model.records.map((r) => r.from + (r.index === 0 ? 0 : 1))).toEqual(
      byKind('enduranceGrowing'),
    );
    expect(model.records.map((r) => r.cross).filter(Boolean)).toEqual(byKind('chronoLead'));
    for (let time = model.start; time <= model.end; time++) {
      const prefix = buildTimeline(
        gestures.filter((g) => g.TimeStamp <= time),
        time,
      );
      const values = standingsAt(model, cursorAt(model, time));
      expect(values[1]).toEqual({ index: prefix.endurance.index, seconds: prefix.endurance.hold });
      expect(values[2]).toEqual({ index: prefix.chrono.index, seconds: prefix.chrono.duration });
    }
  });
});

describe('confirmed history', () => {
  const cycle = {
    RoundNum: 0,
    TimeStamp: start + 400,
    WinnerAddr: A,
    EnduranceWinnerAddr: B,
    ChronoWarriorAddr: A,
    RoundStats: { TotalBids: 2, EnduranceChampionDuration: 300, ChronoWarriorDuration: 200 },
  } as unknown as RoundInfo;
  const first = event(1, 0),
    last = event(2, 100, B);
  it('accepts a different finalizer, orders a legacy response without mutation and preserves Cycle 0', () => {
    const rows = [last, first];
    expect(validateHistory(cycle, rows)).toEqual([first, last]);
    expect(rows[0]).toBe(last);
  });
  it.each([
    [first],
    [first, first],
    [first, { ...last, RoundNum: 1 }],
    [first, { ...last, BidPosition: 4 }],
    [first, { ...last, TimeStamp: cycle.TimeStamp + 1 }],
    [first, { ...last, BidderAddr: A }],
    [first, { ...last, TimeStamp: start + 115 }],
  ])('rejects missing, duplicate, inconsistent or cross-cycle rows', (...rows) => {
    expect(() => validateHistory(cycle, rows)).toThrow();
  });
  it('checks the last CST address and prefers protocol order for same-second gestures', () => {
    const earlier = { ...first, GestureType: 2 };
    const later = { ...last, TimeStamp: start };
    const record = {
      ...cycle,
      RoundStats: { TotalBids: 2 },
      ChronoWarriorAddr: B,
      LastCstBidderAddr: A,
    };
    expect(validateHistory(record, [later, earlier])).toEqual([earlier, later]);
    expect(() => validateHistory({ ...record, LastCstBidderAddr: B }, [earlier, later])).toThrow();
  });
});
