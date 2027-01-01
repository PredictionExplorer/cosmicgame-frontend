/** Loopback data for the production build, SSR, and browser reads in the mocked CI tier.
 * Individual browser routes still take precedence, including outage and empty-state tests. */
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { resolve } from 'node:path';

import { cstGestureRecord } from './gesture-detail-fixture';
import { gestures, specialRecipients } from './home-gesture-chat-fixtures';
import { qualityRecords } from './zh-quality-mocks';
import { roundInfo, anchorAction } from './zh-sprint4-helpers';
import { ZH_ROUTE_FIXTURES } from './zh-route-inventory';

const { cycle, gestureId, actionId, contributionId } = ZH_ROUTE_FIXTURES;
const { dashboard, tokenInfo, gestureInfo, contribution } = qualityRecords;
const frame = readFileSync(resolve('public/images/landing/signature-23.webp'));
const collection = [
  tokenInfo,
  ...Array.from({ length: 30 }, (_, index) => ({
    ...tokenInfo,
    TokenId: 30 - index,
    TokenName: index % 3 === 0 ? `Signature ${30 - index}` : '',
    Seed: (30 - index).toString(16).padStart(64, '0'),
    Staked: index % 2 === 0,
  })),
];
const artworkPaths = new Set(
  collection.flatMap(({ Seed }) =>
    ['thumb_card.webp', 'thumb_micro.webp', 'images/web/full.webp'].map(
      (file) => `/images/new/cosmicsignature/0x${Seed}/${file}`,
    ),
  ),
);

// lexicon-allow-start: these fixture endpoints and JSON fields follow the sealed backend wire format.
const activity = gestures.map((gesture) => ({ ...gesture, RoundNum: cycle })).reverse();
const firstRecord = {
  ...roundInfo,
  RoundNum: 1,
  ClaimPrizeTx: { Tx: { ...roundInfo.ClaimPrizeTx.Tx, EvtLogId: 100, TxId: 100 } },
  MainPrize: { ...roundInfo.MainPrize, NftTokenId: 1 },
};
const responses: Record<string, unknown> = {
  'statistics/dashboard': {
    ...dashboard,
    LastBidderAddr: activity[0]!.BidderAddr,
    CurNumBids: activity.length,
  },
  'statistics/unique/bidders': {
    UniqueBidders: [
      {
        BidderAid: '1',
        BidderAddr: activity[0]!.BidderAddr,
        NumBids: activity.length,
        MaxBidAmountEth: 0.11,
      },
    ],
  },
  'statistics/unique/winners': {
    UniqueWinners: [
      {
        WinnerAid: '1',
        WinnerAddr: firstRecord.MainPrize.WinnerAddr,
        PrizesCount: 1,
        MaxWinAmountEth: firstRecord.MainPrize.EthAmountEth,
        PrizesSum: firstRecord.MainPrize.EthAmountEth,
      },
    ],
  },
  'statistics/unique/donors': {
    UniqueDonors: [
      {
        DonorAid: '1',
        DonorAddr: contribution.DonorAddr,
        CountDonations: 1,
        TotalDonatedEth: contribution.AmountEth,
      },
    ],
  },
  'donations/charity/withdrawals': { CharityWithdrawals: [] },
  'staking/cst/staked_tokens/all': { StakedTokensCST: [] },
  'staking/randomwalk/staked_tokens/all': { StakedTokensRWalk: [] },
  'time/current': { CurrentTimeStamp: dashboard.CurRoundPrizeTime - 7_265 },
  'rounds/current/time': { CurRoundPrizeTime: dashboard.CurRoundPrizeTime },
  'bid/current_special_winners': specialRecipients,
  'bid/eth_price': {
    AuctionDuration: '3600',
    ETHPrice: '100000000000000000',
    SecondsElapsed: '120',
  },
  'bid/cst_price': {
    AuctionDuration: '3600',
    CSTPrice: '20000000000000000000',
    SecondsElapsed: '120',
  },
  'bid/used_randomwalk_nfts': { UsedRwalkNFTs: [] },
  get_banned_bids: [],
  'rounds/info/1': { RoundInfo: firstRecord },
  [`rounds/info/${cycle}`]: { RoundInfo: roundInfo },
  [`bid/info/${gestureId}`]: gestureInfo,
  [`bid/info/${cstGestureRecord.BidInfo.Tx.EvtLogId}`]: cstGestureRecord,
  [`staking/cst/actions/info/${actionId}`]: anchorAction,
  [`donations/eth/with_info/info/${contributionId}`]: { ETHDonation: contribution },
};

function readApi(path: string) {
  if (Object.hasOwn(responses, path)) return responses[path];
  const parts = path.split('/');
  if (path.startsWith('cst/list/all/')) {
    const offset = Number(parts[3]);
    return { CosmicSignatureTokenList: collection.slice(offset, offset + Number(parts[4])) };
  }
  if (path.startsWith('cst/info/')) {
    const record = collection.find((item) => item.TokenId === Number(parts[2]));
    return record ? { TokenInfo: record } : undefined;
  }
  if (path.startsWith('bid/list/by_round/')) {
    const rows = parts[4] === '1' ? activity : [...activity].reverse();
    const offset = Number(parts[5]);
    return {
      BidsByRound: Number(parts[3]) === cycle ? rows.slice(offset, offset + Number(parts[6])) : [],
    };
  }
  if (path.startsWith('bid/list/all/')) return { Gestures: activity };
  if (path.startsWith('rounds/list/')) return { Rounds: [roundInfo, firstRecord] };
  return undefined;
}
// lexicon-allow-end

type RpcRequest = { id: number; method: string };
function readRpc(request: RpcRequest) {
  const values: Record<string, unknown> = {
    eth_chainId: '0xa4b1',
    net_version: '42161',
    eth_blockNumber: '0x64',
    eth_getBalance: '0x0',
    eth_getCode: '0x',
    eth_call: '0x',
  };
  const header = { jsonrpc: '2.0', id: request.id };
  return Object.hasOwn(values, request.method)
    ? { ...header, result: values[request.method] }
    : { ...header, error: { code: -32601, message: 'Unsupported method' } };
}

const fixtureUrl = new URL(process.env.NEXT_PUBLIC_API_URL!);
createServer(async (req, res) => {
  const path = new URL(req.url ?? '/', fixtureUrl).pathname;
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.writeHead(204).end();
    return;
  }
  if (artworkPaths.has(path)) {
    res.writeHead(200, { 'Content-Type': 'image/webp' }).end(frame);
    return;
  }
  res.setHeader('Content-Type', 'application/json');
  if (req.method === 'POST' && path === '/rpc') {
    try {
      const chunks: Buffer[] = [];
      for await (const chunk of req) chunks.push(Buffer.from(chunk));
      const request = JSON.parse(Buffer.concat(chunks).toString()) as RpcRequest | RpcRequest[];
      res.end(JSON.stringify(Array.isArray(request) ? request.map(readRpc) : readRpc(request)));
    } catch {
      res.writeHead(400).end();
    }
    return;
  }
  const data = path.startsWith('/api/cosmicgame/')
    ? readApi(path.slice('/api/cosmicgame/'.length))
    : undefined;
  if (data === undefined) {
    // The legacy API reports a missing numeric record as a 400 with this
    // response body. An unknown endpoint (including v2 discovery) is a 404.
    const missingRecord = path.startsWith('/api/cosmicgame/') && /\/info\/\d+$/.test(path);
    res.writeHead(missingRecord ? 400 : 404).end(JSON.stringify({ error: 'record not found' }));
    return;
  }
  res.end(JSON.stringify(data));
}).listen(Number(fixtureUrl.port), '127.0.0.1');
