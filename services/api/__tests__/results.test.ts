import { retrievalState, sumResults } from '@/lib/cycle-history/results';

import { apiGet } from '../client';
import { getWalletResults } from '../results';

jest.mock('../client', () => ({ apiGet: jest.fn(), isServerFailure: () => false }));
jest.mock('../chat', () => ({ getChatApiBase: () => 'https://example.com/api/cosmicgame' }));
const read = jest.mocked(apiGet);
const address = '0x' + '1'.repeat(40);
const other = '0x' + '2'.repeat(40);
const completed = {
  round: 0,
  status: 'completed',
  donatedNftCount: 0,
  erc20DonationCount: 0,
  mainPrize: {
    winnerAddress: other,
    nftTokenId: 0,
    secondaryPrizeClaimDeadline: '2026-07-20T07:00:02Z',
  },
};
const eth = {
  round: 0,
  winnerAddress: address,
  winnerIndex: 1,
  type: 'bidderRaffleEth',
  ethAmountWei: '1000000000000000001',
};
const held = {
  round: 0,
  source: 'raffle', // lexicon-allow-backend-type
  winnerIndex: 1,
  ethAmountWei: eth.ethAmountWei,
  claimed: false,
};
const anchor = {
  round: 0,
  depositId: 4,
  rewardWei: '20',
  pendingWei: '8',
  claimedWei: '12',
  stakedNftCount: 3,
  totalDepositWei: '2000000',
};

function page(data: unknown[], nextCursor?: string) {
  return { data, meta: { limit: 200, nextCursor } };
}
function serve(overrides: Record<string, unknown> = {}) {
  const responses: Record<string, unknown> = {
    rounds: page([completed]),
    prizes: page([]),
    'staking/cst/deposits': page([]),
    ...overrides,
  };
  read.mockImplementation(async (url) => {
    const path = new URL(url);
    const route = path.pathname
      .replace('/api/v2/cosmicgame/', '')
      .replace('users/' + address + '/', '');
    const raw = responses[route + (path.searchParams.get('cursor') ?? '')];
    if (raw === undefined) throw new Error('Unexpected endpoint ' + route);
    return { data: raw } as Awaited<ReturnType<typeof apiGet>>;
  });
}
beforeEach(() => read.mockReset());

it('keeps Cycle 0 available even for an unknown wallet, and skips unneeded lookups', async () => {
  serve();
  const result = await getWalletResults(address);
  expect(result.get(0)).toMatchObject({
    sources: [],
    ethWei: 0n,
    cstWei: 0n,
    tokenIds: [],
    pendingAttachments: 0,
  });
  expect(result.get(1)).toBeUndefined();
  expect(read).toHaveBeenCalledTimes(3);
});

it('joins repeated selections by slot, preserves exact wei, and counts only the wallet share of anchors', async () => {
  serve({
    prizes: page([eth, { ...eth, winnerIndex: 2 }], 'more'),
    prizesmore: page([
      {
        round: 0,
        winnerAddress: address,
        winnerIndex: 0,
        type: 'randomWalkStakerRaffleCst',
        cstAmountWei: '85',
      },
      {
        round: 0,
        winnerAddress: address,
        winnerIndex: 0,
        type: 'randomWalkStakerRaffleNft',
        nftTokenId: 93,
      },
    ]),
    'raffle-eth-deposits': page([
      { ...held, winnerIndex: 2, claimed: true, withdrawal: { beneficiaryAddress: other } },
      held,
    ]),
    'staking/cst/deposits': page([anchor]),
  });
  const results = await getWalletResults(address);
  const cycle = results.get(0)!;
  expect(cycle.sources.map((s) => s.track)).toEqual(['stellar', 'anchored', 'anchor']);
  expect(cycle.sources[0]).toMatchObject({
    ethSelections: 2,
    otherRecipientWei: 1000000000000000001n,
  });
  expect(cycle).toMatchObject({
    ethWei: 2000000000000000022n,
    pendingEthWei: 1000000000000000001n,
    pendingAnchorWei: 8n,
    cstWei: 85n,
    tokenIds: [93],
    deadline: 1784530802,
  });
  expect(retrievalState(cycle)).toBe('pending');
  expect(sumResults([cycle])).toEqual({ ethWei: cycle.ethWei, cstWei: 85n, tokenIds: [93] });
});

it('keeps directly sent assets, attached NFTs and arbitrary token base units separate', async () => {
  serve({
    rounds: page([
      {
        ...completed,
        donatedNftCount: 1,
        erc20DonationCount: 1,
        mainPrize: {
          winnerAddress: address,
          nftTokenId: 0,
          nftTokenIds: [0, 1, 2],
          numCosmicSignatureNfts: 3,
        },
      },
    ]),
    prizes: page([
      { ...eth, type: 'mainPrizeEth' },
      ...[0, 1, 2].map((i) => ({
        round: 0,
        winnerAddress: address,
        winnerIndex: i,
        type: 'mainPrizeNft',
        nftTokenId: i,
      })),
    ]),
    'donated-nfts': page([
      { round: 0, donationIndex: 0, tokenId: 9, tokenAddress: other, claimed: false },
    ]),
    'donated-erc20': page([
      {
        round: 0,
        tokenAddress: other,
        donatedBaseUnits: '175',
        claimedBaseUnits: '154',
        remainingBaseUnits: '21',
      },
    ]),
  });
  const cycle = (await getWalletResults(address)).get(0)!;
  expect(cycle).toMatchObject({
    ethWei: 1000000000000000001n,
    cstWei: 0n,
    pendingEthWei: 0n,
    pendingAttachments: 2,
    deadline: null,
    tokenIds: [0, 1, 2],
  });
  expect(cycle.attachments[1]?.remainingBaseUnits).toBe(21n);
  expect(retrievalState(cycle)).toBe('pending');
});

it.each([
  undefined,
  page([]),
  page([{ ...held, ethAmountWei: '0' }]),
  page([{ ...held, claimed: true }]),
])('preserves the original amounts if secondary deposit status is uncertain', async (ledger) => {
  serve({ prizes: page([eth]), 'raffle-eth-deposits': ledger });
  const result = (await getWalletResults(address)).get(0)!;
  expect(result.pendingEthWei).toBeNull();
  expect(result.ethWei).toBe(1000000000000000001n);
  expect(retrievalState(result)).toBe('unknown');
});

it('never equates a failed attachment read with no pending assets', async () => {
  serve({
    rounds: page([
      { ...completed, donatedNftCount: 1, mainPrize: { winnerAddress: address, nftTokenId: 0 } },
    ]),
    prizes: page([
      { round: 0, winnerAddress: address, winnerIndex: 0, type: 'mainPrizeNft', nftTokenId: 0 },
    ]),
  });
  const cycle = (await getWalletResults(address)).get(0)!;
  expect(cycle.pendingAttachments).toBeNull();
  expect(retrievalState(cycle)).toBe('unknown');
});

it.each([
  { prizes: page([eth, eth]) },
  { prizes: page([{ ...eth, winnerAddress: other }]) },
  { prizes: page([{ ...eth, ethAmountWei: undefined }]) },
  { prizes: page([{ ...eth, type: 'newType' }]) },
  { prizes: page([{ ...eth, round: 2 }]) },
  { prizes: page([eth], 'next'), prizesnext: page([{ ...eth, winnerIndex: 2 }], 'next') },
  { 'staking/cst/deposits': page([{ ...anchor, pendingWei: '9' }]) },
  { 'staking/cst/deposits': undefined },
  {
    rounds: page([{ ...completed, mainPrize: { ...completed.mainPrize, winnerAddress: address } }]),
  },
])('rejects wrong, repeated and incomplete result data', async (overrides) => {
  serve(overrides);
  await expect(getWalletResults(address)).rejects.toThrow();
});

it.each([
  [{ eventLogId: 2, round: 0, tokenAddress: other, amountBaseUnits: '5' }, 'complete'],
  [{ eventLogId: 2, round: 0, tokenAddress: address, amountBaseUnits: '5' }, 'unknown'],
  [{ eventLogId: 2, round: 0, tokenAddress: other, amountBaseUnits: '6' }, 'unknown'],
] as const)(
  'reconciles multiple ERC-20 contributions before accepting one retrieved balance',
  async (second, status) => {
    const signature = { winnerAddress: address, nftTokenId: 0, ethAmountWei: '1' };
    serve({
      rounds: page([{ ...completed, mainPrize: signature, erc20DonationCount: 2 }]),
      prizes: page([
        { ...eth, type: 'mainPrizeEth', ethAmountWei: '1' },
        { round: 0, winnerAddress: address, winnerIndex: 0, type: 'mainPrizeNft', nftTokenId: 0 },
      ]),
      'donated-erc20': page([
        {
          round: 0,
          tokenAddress: other,
          donatedBaseUnits: '10',
          claimedBaseUnits: '10',
          remainingBaseUnits: '0',
          lastClaim: { claimerAddress: address },
        },
      ]),
      'rounds/0/erc20-donations': page([
        { eventLogId: 1, round: 0, tokenAddress: other, amountBaseUnits: '5' },
        second,
      ]),
    });
    const result = (await getWalletResults(address)).get(0)!;
    expect(retrievalState(result)).toBe(status);
  },
);
it('rejects a missing ETH row even if the main Signature token is present', async () => {
  serve({
    rounds: page([
      { ...completed, mainPrize: { winnerAddress: address, nftTokenId: 0, ethAmountWei: '8' } },
    ]),
    prizes: page([
      { round: 0, winnerAddress: address, winnerIndex: 0, type: 'mainPrizeNft', nftTokenId: 0 },
    ]),
  });
  await expect(getWalletResults(address)).rejects.toThrow('Incomplete Signature');
});
it('rejects a contradictory anchor status', async () => {
  serve({ 'staking/cst/deposits': page([{ ...anchor, fullyClaimed: true }]) });
  await expect(getWalletResults(address)).rejects.toThrow();
});
