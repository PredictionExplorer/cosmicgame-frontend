import type { CSTAnchorDistribution, GestureInfo, RoundInfo } from '@/services/api/types';

import { buildTimeline } from '../timeline';
import {
  allocationLedger,
  championRows,
  cycleTokens,
  cycleHref,
  participantHref,
  participationStats,
  participationWei,
  roleHref,
} from '../summary';

const A = '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const B = '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb';
const cycle = {
  RoundNum: 0,
  WinnerAddr: A,
  TokenId: 0,
  NftTokenIds: [0, 1, 2],
  LastCstBidderAddr: '',
  LastCstBidderERC721TokenId: 0,
  StakingDepositAmountEth: 0.3,
  StakingNumStakedTokens: 7,
  AllPrizes: [
    { RecordType: 0, WinnerAddr: A, AmountEth: 3 },
    { RecordType: 2, WinnerAddr: A, TokenId: 0 },
    { RecordType: 12, WinnerAddr: B, TokenId: 3 },
    { RecordType: 15, AmountEth: 0.3 },
    { RecordType: 18, WinnerAddr: A, AmountEth: 0.1 },
  ],
} as RoundInfo;
const anchor = (addr: string, eth: number, n: number) =>
  ({
    StakerAddr: addr,
    StakerNumStakedNFTs: n,
    StakerAmountEth: eth,
    AmountEth: 0.3,
    RoundNum: 0,
  }) as CSTAnchorDistribution;
const gesture = (addr: string, time: number, amount: string) =>
  ({
    BidderAddr: addr,
    TimeStamp: time,
    CSTReward: amount,
    GestureType: 0,
    BlockNum: 517064940,
  }) as GestureInfo;

describe('cycle history summaries', () => {
  it('substitutes wallet shares once, ignores retrievals and counts actual anchored NFTs', () => {
    const { ledger, holders, tokens } = allocationLedger(cycle, [
      anchor(A, 0.1, 1),
      anchor(B, 0.2, 2),
    ]);
    expect([holders, tokens]).toEqual([2, 3]);
    expect(ledger.filter((x) => x.RecordType === 15).map((x) => x.AmountEth)).toEqual([0.1, 0.2]);
    expect(ledger.some((x) => x.RecordType === 18)).toBe(false);
  });
  it('keeps the aggregate and marks missing, partial and duplicated holder histories unknown', () => {
    for (const rows of [
      undefined,
      [],
      [anchor(A, 0.2, 2)],
      [anchor(A, 0.1, 1), anchor(A, 0.2, 2)],
      [anchor(B, -0.3, 2)],
    ]) {
      const info = allocationLedger(cycle, rows);
      expect(info.holders).toBeNull();
      expect(info.ledger.filter((x) => x.RecordType === 15)).toEqual([cycle.AllPrizes[3]]);
    }
  });
  it('identifies a genuine empty distribution', () => {
    const data = allocationLedger({ ...cycle, StakingDepositAmountEth: 0, AllPrizes: [] }, []);
    expect(data).toEqual({ ledger: [], holders: 0, tokens: 0 });
  });
  it('preserves token zero and all primary artworks, deduplicating the role and ledger', () => {
    expect(cycleTokens(cycle)).toEqual([
      [0, A],
      [1, A],
      [2, A],
      [3, B],
    ]);
  });
  it('keeps repeated and simultaneous gestures and separates reigns from holds', () => {
    const g = [
      gesture(A, 1, '0'),
      gesture(A, 1, '50'),
      gesture(B, 101, '30'),
      gesture(A, 202, '20'),
    ];
    const timeline = buildTimeline(g, 453);
    expect(participationStats(timeline, A)).toMatchObject({
      longest: 251,
      held: 351,
      methods: [3, 0, 0],
    });
    expect(participationStats(timeline, A).events[0]?.hold).toBe(0);
    expect(championRows(timeline)[0]).toEqual({
      participant: A,
      championTime: 251,
      chronoWarrior: 200,
    });
  });
  it('attributes only exact known credits; the same consecutive wallet occupies both positions', () => {
    const context = { chainId: 1, protocolAddress: B };
    const g = [
      gesture(A, 100, '0'),
      gesture(A, 101, '50'),
      {
        ...gesture(B, 103, '30'),
        PreviousBidderAddr: A,
        PreviousBidderCstRewardAmount: '30',
        ThisBidderCstRewardAmount: '0',
      },
    ];
    expect(participationWei(g, A, context)).toBe(80n);
    expect(participationWei(g, B, context)).toBe(0n);
    expect(participationWei([...g, gesture(A, 111, '4')], A, context)).toBeNull();
  });
  it('links to the right record including the first cycle', () => {
    expect(participantHref(A, 0)).toBe('/allocation?address=' + A + '&cycle=0#participant');
    expect(cycleHref(0, A)).toBe('/allocation/0?wallet=' + A);
    expect(cycleHref(1, undefined, 'view=replay')).toBe('/allocation/1?view=replay#timeline');
    expect(roleHref(3, 'chrono', A)).toBe('/allocation/3?moment=chrono&wallet=' + A + '#timeline');
    expect(roleHref(3, 'endurance')).toBe('/allocation/3?moment=endurance#timeline');
  });
});
