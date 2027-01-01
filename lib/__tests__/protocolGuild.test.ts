import { protocolFacts } from '@/content/protocol-facts';

import type { CharityWithdrawal } from '@/services/api/types';

import { summarizeGuildTransfers } from '../protocolGuild';

const transfer: CharityWithdrawal = {
  EvtLogId: 1,
  TxHash: `0x${'a'.repeat(64)}`,
  TimeStamp: 1_800_000_000,
  DestinationAddr: protocolFacts.publicGoodsBeneficiary.address.toLowerCase(),
  Amount: '1000000000000000001',
  AmountEth: 1,
};

describe('summarizeGuildTransfers', () => {
  it('counts distinct positive Guild events, using exact wei and the latest event time', () => {
    expect(
      summarizeGuildTransfers([
        transfer,
        { ...transfer, EvtLogId: '1', TxHash: transfer.TxHash.toUpperCase() },
        { ...transfer, EvtLogId: 2, Amount: '2' },
        {
          ...transfer,
          EvtLogId: 3,
          TxHash: `0x${'b'.repeat(64)}`,
          DestinationAddr: protocolFacts.publicGoodsBeneficiary.address,
          TimeStamp: transfer.TimeStamp - 100,
          Amount: '5000000000000000000',
        },
        { ...transfer, EvtLogId: 4, Amount: '0', TimeStamp: transfer.TimeStamp + 100 },
        {
          ...transfer,
          EvtLogId: 5,
          DestinationAddr: protocolFacts.contractAddresses.publicGoodsVault,
          TimeStamp: transfer.TimeStamp + 200,
        },
      ]),
    ).toEqual({ totalWei: 6_000_000_000_000_000_003n, count: 3, latest: transfer.TimeStamp });
  });

  it('supports legacy decimal-only rows, including a single wei in exponent notation', () => {
    expect(
      summarizeGuildTransfers([
        { ...transfer, Amount: undefined, AmountEth: 0.10041564272868614 },
        { ...transfer, EvtLogId: 2, Amount: null, AmountEth: 1e-18 },
      ]),
    ).toEqual({ totalWei: 100_415_642_728_686_141n, count: 2, latest: transfer.TimeStamp });
  });

  it('also accepts exact integer base units', () => {
    expect(
      summarizeGuildTransfers([
        { ...transfer, Amount: 42 },
        { ...transfer, EvtLogId: 2, Amount: 9007199254740993n },
      ])?.totalWei,
    ).toBe(9_007_199_254_741_035n);
  });

  it('distinguishes an available ledger with no Guild payments from an unavailable ledger', () => {
    const empty = { totalWei: 0n, count: 0, latest: null };
    expect(summarizeGuildTransfers([])).toEqual(empty);
    expect(summarizeGuildTransfers([{ ...transfer, Amount: '0' }])).toEqual(empty);
    expect(summarizeGuildTransfers(null)).toBeNull();
    expect(summarizeGuildTransfers(undefined)).toBeNull();
  });

  it.each([
    { Amount: 'bad' },
    { Amount: Number.MAX_SAFE_INTEGER + 1 },
    { Amount: '-1' },
    { Amount: String(1n << 256n) },
    { Amount: undefined, AmountEth: Number.NaN },
    { Amount: undefined, AmountEth: 1e-20 },
    { DestinationAddr: '' },
    { TimeStamp: Number.NaN },
    { EvtLogId: '' },
  ])('withholds the total if a row is unusable (%o)', (invalid) => {
    const row = { ...transfer, EvtLogId: 2, ...invalid };
    expect(summarizeGuildTransfers([row])).toBeNull();
    expect(summarizeGuildTransfers([transfer, row])).toBeNull();
  });
});
