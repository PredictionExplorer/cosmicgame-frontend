import { archivedReport } from '../readRecipients';
import {
  buildRecipientReport,
  groupCredits,
  highlight,
  rankRecipients,
  type CycleCredit,
} from '../recipients';

const first = '0x' + 'Aa'.repeat(20);
const second = '0x' + 'bc'.repeat(20);

function record(type: number, cycle: number, value: string | number, address = first, index = 0) {
  return {
    RecordType: type,
    RoundNum: cycle,
    WinnerAddr: address,
    WinnerIndex: index,
    ...(typeof value === 'number' ? { TokenId: value } : { Amount: value }),
  };
}

describe('allocations across finalized cycles', () => {
  const rows = [
    record(0, 1, '9999999999999999999'),
    record(1, 1, '1000000000000000000000'),
    record(2, 1, 4),
    record(2, 1, 5, first, 1),
    record(2, 1, 6, first, 2),
    record(3, 1, 7),
    record(4, 1, '300'),
    record(5, 1, 8),
    record(6, 1, '200'),
    record(7, 1, '9'),
    record(8, 1, '100'),
    record(9, 1, 9),
    record(10, 1, '1'),
    record(10, 1, '1', first, 1),
    record(11, 1, '500', second),
    record(12, 1, 10, second),
    record(13, 1, '500', second),
    record(14, 1, 11, second),
    record(15, 1, '9999', '(collective)'),
    record(16, 1, 45),
    record(17, 1, '9999'),
    record(18, 1, '9'),
    record(0, 0, '5', first.toLowerCase()),
    record(1, 0, '600'),
    record(2, 0, 0),
    record(3, 0, 1),
    record(5, 0, 2),
    record(7, 0, '4'),
    record(9, 0, 3),
  ];

  it('adds base units exactly, folds address case, counts token zero and every multi-imprint, and excludes retrievals', () => {
    const report = buildRecipientReport(groupCredits(rows));
    expect(report.through).toBe(1);
    expect(report.recipients).toHaveLength(2);
    expect(report.recipients[0]).toMatchObject({
      address: first,
      eth: 10_000_000_000_000_000_019n,
      cst: 1_000_000_000_000_000_001_200n,
      nfts: 10,
    });
    expect(report.recipients[1]).toMatchObject({
      address: second,
      eth: 0n,
      cst: 1000n,
      nfts: 2,
    });
  });

  it('counts each title once per cycle, including repeat holders and multiple roles for one wallet', () => {
    const history = groupCredits(rows)[first]!;
    expect(history.map((c) => c.cycle)).toEqual([1, 0]);
    expect(history.map((c) => c.roles)).toEqual([
      ['signature', 'finalCst', 'endurance', 'chrono'],
      ['signature', 'finalCst', 'endurance', 'chrono'],
    ]);
    expect(highlight(history)).toEqual({ kind: 'consecutive', count: 2 });
    expect(highlight(history.slice(0, 1))).toEqual({ kind: 'double', cycle: 1 });
  });

  it('counts repeated ETH and NFT selections without counting accompanying CST twice', () => {
    const grouped = groupCredits(rows);
    expect(grouped[first]![0]!.selections).toBe(2);
    expect(grouped[second]![0]!.selections).toBe(2);
    expect(grouped[first]![1]!.selections).toBe(0);
  });

  it('never infers an unbroken sequence from two separated finalizations', () => {
    const credit: CycleCredit = {
      cycle: 3,
      eth: '1',
      cst: '2',
      tokens: [6],
      roles: ['signature'],
      selections: 0,
    };
    const other = { ...credit, cycle: 1, tokens: [1, 2, 3] };
    expect(highlight([credit, other])).toEqual({ kind: 'collection', cycle: 1, count: 3 });
    expect(highlight([credit])).toEqual({ kind: 'first', cycle: 3 });
  });

  it('sorts by exact amounts before rounding, keeping tied results deterministic', () => {
    const report = buildRecipientReport(
      groupCredits([
        record(0, 0, '1000000000000000001', second),
        record(2, 0, 0, second),
        record(0, 1, '1000000000000000000'),
        record(2, 1, 1),
        record(1, 1, '7'),
      ]),
    );
    expect(rankRecipients(report.recipients, 'eth')[0]?.address).toBe(second);
    expect(rankRecipients(report.recipients, 'cst')[0]?.address).toBe(first);
    expect(rankRecipients(report.recipients, 'nfts')).toEqual(
      rankRecipients([...report.recipients].reverse(), 'nfts'),
    );
  });

  it.each([
    null,
    {},
    record(-1, 2, '4'),
    record(99, 2, '4'),
    record(1, 2, '1.2'),
    record(1, 2, '-1'),
    record(1, 2, (1n << 256n).toString()),
    record(2, 2, -1),
    record(0, 2, '1', 'invalid'),
    record(0, 2, '1', '0x' + '0'.repeat(40)),
    record(2, 2, 4),
    rows[0],
  ])('rejects invalid or replayed entries (%#)', (row) => {
    expect(() => groupCredits([...rows, row])).toThrow();
  });

  it('rejects missing cycles or gaps in the imprint sequence', () => {
    expect(() => groupCredits([])).toThrow();
    expect(() => groupCredits([record(0, 1, '1'), record(2, 1, 0)])).toThrow();
    expect(() => groupCredits([record(0, 0, '1'), record(2, 0, 1)])).toThrow();
  });
});

describe('Arbitrum exhibition fallback', () => {
  it('reconciles all 98 Signatures in cycles 0–3 and the 18 original recipients', () => {
    const { through, recipients } = archivedReport;
    expect(through).toBe(3);
    expect(recipients).toHaveLength(18);
    const ids = recipients.flatMap((r) => r.history.flatMap((c) => c.tokens));
    expect(ids.sort((a, b) => a - b)).toEqual(Array.from({ length: 98 }, (_, i) => i));
    expect(rankRecipients(recipients, 'eth')[0]).toMatchObject({
      address: '0xA169574D0d353E3010997A3E64846b7D1B2a63B6',
      eth: 30_937_825_421_122_411_510n,
      cst: 10_000n * 10n ** 18n,
      nfts: 10,
    });
    expect(rankRecipients(recipients, 'nfts')[0]).toMatchObject({
      cst: 25_000n * 10n ** 18n,
      nfts: 25,
    });
  });
});
