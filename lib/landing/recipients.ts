import type { CycleRoleId } from '@/components/winnings/cycleRoles';
import { allocationAmountUnit, isRecipientAddress, recipientKey } from '@/utils/allocationRecords';

export const METRICS = ['eth', 'cst', 'nfts'] as const;
export const HALL_SIZE = 3;
export type Metric = (typeof METRICS)[number];

/** ETH and CST stay in base units, including in the checked-in historical record. */
export interface CycleCredit {
  cycle: number;
  eth: string;
  cst: string;
  tokens: number[];
  roles: CycleRoleId[];
  selections: number;
}

export interface Recipient {
  address: string;
  eth: bigint;
  cst: bigint;
  nfts: number;
  history: CycleCredit[];
}

export interface RecipientReport {
  through: number;
  recipients: Recipient[];
}

// A title can issue multiple assets (including several NFTs). Each title counts once
// per finalized cycle. Stellar Selection can repeat and is not a title.
const TITLE: Partial<Record<number, CycleRoleId>> = {
  0: 'signature',
  3: 'finalCst',
  5: 'endurance',
  7: 'chrono',
};

const isIndex = (n: unknown): n is number =>
  typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;

/**
 * Reduce the complete indexer history to direct, original allocations per wallet.
 * The collective Anchor Distribution (15), attachment retrievals (16–17) and
 * timeout retrievals (18) are not new allocations to individual recipients.
 * A partial page must never be published as someone's lifetime total.
 */
export function groupCredits(rows: readonly unknown[]): Record<string, CycleCredit[]> {
  const wallets = new Map<string, { address: string; cycles: Map<number, CycleCredit> }>();
  const events = new Set<string>();
  const tokens = new Set<number>();
  const finalized = new Set<number>();
  let lastCycle = -1;
  let lastToken = -1;

  for (const value of rows) {
    if (!value || typeof value !== 'object') throw new Error('Invalid allocation');
    const row = value as Record<string, unknown>;
    const { RecordType: type, RoundNum: cycle, WinnerIndex: index, WinnerAddr: address } = row;
    if (!isIndex(type) || type > 18) throw new Error('Unknown allocation type');
    if (type >= 15) continue;
    if (
      !isIndex(cycle) ||
      !isIndex(index) ||
      !isRecipientAddress(address) ||
      /^0x0{40}$/.test(address)
    ) {
      throw new Error('Invalid recipient or cycle');
    }
    const event = [cycle, type, index].join('/');
    if (events.has(event)) throw new Error('Duplicate allocation');
    events.add(event);
    lastCycle = Math.max(lastCycle, cycle);
    if (type === 0) finalized.add(cycle);

    const key = recipientKey({ WinnerAddr: address });
    const wallet = wallets.get(key) ?? { address, cycles: new Map<number, CycleCredit>() };
    wallets.set(key, wallet);
    const credit: CycleCredit = wallet.cycles.get(cycle) ?? {
      cycle,
      eth: '0',
      cst: '0',
      tokens: [],
      roles: [],
      selections: 0,
    };
    wallet.cycles.set(cycle, credit);
    const unit = allocationAmountUnit(type);
    if (unit === 'nft') {
      const id = row.TokenId;
      if (!isIndex(id) || tokens.has(id)) throw new Error('Invalid or duplicate Signature');
      tokens.add(id);
      lastToken = Math.max(lastToken, id);
      credit.tokens.push(id);
    } else if (unit === 'eth' || unit === 'cst') {
      const amount = row.Amount;
      if (
        typeof amount !== 'string' ||
        !/^\d{1,78}$/.test(amount) ||
        BigInt(amount) >= 1n << 256n
      ) {
        throw new Error('Invalid allocation amount');
      }
      credit[unit] = (BigInt(credit[unit]) + BigInt(amount)).toString();
    }
    const role = TITLE[type];
    if (role && !credit.roles.includes(role)) credit.roles.push(role);
    // A selection is one ETH deposit (10) or one NFT (12, 14). The
    // matching CST rows (11, 13) belong to those same NFT selections.
    if (type === 10 || type === 12 || type === 14) credit.selections++;
  }
  // Both series start at zero. Gaps indicate a missing page or an incomplete index.
  if (
    !finalized.size ||
    finalized.size !== lastCycle + 1 ||
    tokens.size !== lastToken + 1 ||
    !tokens.size
  ) {
    throw new Error('Incomplete allocation history');
  }
  return Object.fromEntries(
    Array.from(wallets.values(), ({ address, cycles }) => [
      address,
      Array.from(cycles.values()).sort((a, b) => b.cycle - a.cycle),
    ]),
  );
}

export function rankRecipients(recipients: readonly Recipient[], metric: Metric): Recipient[] {
  return [...recipients].sort((a, b) => {
    for (const key of [metric, ...METRICS]) {
      if (a[key] !== b[key]) return a[key] > b[key] ? -1 : 1;
    }
    return a.address.toLowerCase().localeCompare(b.address.toLowerCase(), 'en');
  });
}

export function buildRecipientReport(credits: Record<string, CycleCredit[]>): RecipientReport {
  let through = 0;
  const recipients = Object.entries(credits).map(([address, history]) => {
    let eth = 0n,
      cst = 0n,
      nfts = 0;
    for (const credit of history) {
      through = Math.max(through, credit.cycle);
      eth += BigInt(credit.eth);
      cst += BigInt(credit.cst);
      nfts += credit.tokens.length;
    }
    return { address, eth, cst, nfts, history };
  });
  return { through, recipients };
}

/** History is newest first. Only adjacent cycle numbers form a sequence. */
export function highlight(history: readonly CycleCredit[]) {
  let consecutive = 0;
  let longest = 0;
  let previous: number | undefined;
  for (const credit of history) {
    if (!credit.roles.includes('signature')) continue;
    consecutive = previous === credit.cycle + 1 ? consecutive + 1 : 1;
    longest = Math.max(longest, consecutive);
    previous = credit.cycle;
  }
  if (longest > 1) return { kind: 'consecutive', count: longest } as const;
  const both = history.find((c) => c.roles.includes('chrono') && c.roles.includes('endurance'));
  if (both) return { kind: 'double', cycle: both.cycle } as const;
  const most = history.reduce((best, c) => (best.tokens.length >= c.tokens.length ? best : c));
  if (most.tokens.length > 1)
    return { kind: 'collection', count: most.tokens.length, cycle: most.cycle } as const;
  return { kind: 'first', cycle: history[history.length - 1]!.cycle } as const;
}
