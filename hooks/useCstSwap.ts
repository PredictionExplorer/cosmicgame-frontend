'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getWalletClient } from '@wagmi/core';
import { useConfig, useConnection, usePublicClient } from 'wagmi';
import { createPublicClient, fallback, http, type Hash, type PublicClient } from 'viem';
import { arbitrum } from 'viem/chains';

import { activeChain } from '@/config/chains';
import { useNow } from '@/hooks/useNow';
import { useRequireChain } from '@/hooks/useRequireChain';
import { decodeCstSwap, type SwapAsset } from '@/lib/cstSwap';
import {
  canSubmitReview,
  parseSwapAmount,
  prepareSwapStep,
  QUOTE_LIFETIME_MS,
  readSwapBalances,
  readSwapQuote,
  type SwapReview,
} from '@/lib/swapReview';
import { isUserRejection } from '@/utils/errors';

const mainnet = activeChain.id === arbitrum.id;
const preview = !mainnet || process.env.NEXT_PUBLIC_SWAP_PREVIEW === '1';
// Non-mainnet apps may preview mainnet quotes, but must never sign or
// mix the connected test wallet's balances with real Arbitrum One data.
const previewClient = mainnet
  ? null
  : createPublicClient({
      chain: arbitrum,
      transport: fallback([http('https://arbitrum-one-rpc.publicnode.com'), http()], {
        retryCount: 0,
      }),
    });

type Status =
  | 'idle'
  | 'sign'
  | 'pending'
  | 'approved'
  | 'success'
  | 'failed'
  | 'cancelled'
  | 'expired'
  | 'accountChanged'
  | 'unknown';

interface Transaction {
  status: Status;
  hash?: Hash;
  amounts?: ReturnType<typeof decodeCstSwap>;
}

export function useCstSwap(open: boolean) {
  const config = useConfig();
  const { address, connector } = useConnection();
  const network = useRequireChain();
  const account = preview ? undefined : address;
  const publicClient = usePublicClient({ chainId: activeChain.id });
  const client: PublicClient = previewClient ?? publicClient!;
  const cache = useQueryClient();
  const [input, setInput] = useState<SwapAsset>('ETH');
  const [raw, setRaw] = useState('');
  const [slippage, setSlippage] = useState(50);
  const [review, setReview] = useState<SwapReview | null>(null);
  const [tx, setTx] = useState<Transaction>({ status: 'idle' });
  const inFlight = useRef(false);
  // A close/reopen or wallet change during an RPC read invalidates even a
  // request whose original account and network later become active again.
  const reviewGeneration = useRef(0);
  useLayoutEffect(() => {
    return () => {
      reviewGeneration.current += 1;
    };
  }, [open, review, account, connector?.uid, network.connectedChainId, network.isWrongChain]);
  const now = useNow(1000);
  const amountIn = parseSwapAmount(raw);
  const output: SwapAsset = input === 'ETH' ? 'CST' : 'ETH';
  const [debounced, setDebounced] = useState<bigint | null>(null);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(amountIn), 300);
    return () => clearTimeout(timer);
  }, [amountIn]);
  const busy = tx.status === 'sign' || tx.status === 'pending';
  const complete = tx.status === 'success' || tx.status === 'unknown';
  const quoteReady =
    open && !!client && !!amountIn && amountIn === debounced && !review && !complete;
  const quote = useQuery({
    queryKey: ['cstSwapQuote', input, amountIn?.toString()],
    queryFn: () => readSwapQuote(client, input, amountIn!),
    enabled: quoteReady,
    retry: false,
    staleTime: 10_000,
    gcTime: 60_000,
    refetchInterval: 20_000,
  });
  // A new direction or keystroke never inherits the previous calculation.
  const current = review ?? (quoteReady && !quote.isError ? quote.data : undefined);
  const remainingMs = current
    ? Math.min(QUOTE_LIFETIME_MS, QUOTE_LIFETIME_MS - (now - current.sampledAtMs))
    : 0;
  const expired = !!current && remainingMs <= 0;
  const balances = useQuery({
    queryKey: ['cstSwapBalances', account],
    queryFn: () => readSwapBalances(client, account!),
    enabled: open && !!client && !!account,
    refetchInterval: 15_000,
    retry: 1,
  });
  const changed = !!review && (review.account !== account || (!preview && network.isWrongChain));
  const step = useQuery({
    queryKey: ['cstSwapStep', account, input, raw, slippage, review?.sampledAtMs],
    queryFn: () => prepareSwapStep(client, review!),
    enabled: open && !!account && !!review && !expired && !changed && !busy && !complete,
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });

  function edit(value: string, asset: SwapAsset = input) {
    if (inFlight.current) return;
    setReview(null);
    setTx({ status: 'idle' });
    setInput(asset);
    setRaw(value);
  }

  function refresh() {
    if (inFlight.current) return;
    edit(raw);
    if (amountIn) void quote.refetch();
    if (account) void balances.refetch();
  }

  function startReview() {
    if (!current || review || inFlight.current || (!preview && (!account || network.isWrongChain)))
      return;
    const next = { ...current, account, slippage };
    if (!canSubmitReview(next, Date.now())) return;
    setTx({ status: 'idle' });
    setReview(next);
  }

  async function submit() {
    const plan = step.data;
    if (
      !open ||
      preview ||
      tx.status === 'failed' ||
      tx.status === 'expired' ||
      tx.status === 'accountChanged' ||
      inFlight.current ||
      complete ||
      !plan ||
      step.isError ||
      step.isFetching ||
      !review ||
      !account ||
      !client ||
      changed
    )
      return;
    inFlight.current = true;
    const generation = reviewGeneration.current;
    let hash: Hash | undefined;
    try {
      if (!canSubmitReview(review, Date.now())) {
        setTx({ status: 'expired' });
        return;
      }
      setTx({ status: 'sign' });
      if (!(await network.ensureCorrectChain())) {
        setTx({ status: 'accountChanged' });
        return;
      }
      if (generation !== reviewGeneration.current) {
        setTx({ status: 'cancelled' });
        return;
      }
      // Simulate the reviewed bytes again just before signing. Fail closed on
      // RPC errors, wallet changes and expired quotes, including after a switch.
      const [chainId, wallet] = await Promise.all([
        client.getChainId(),
        getWalletClient(config, { chainId: arbitrum.id }),
        client.call({ account, ...plan.request }),
      ]);
      if (
        chainId !== arbitrum.id ||
        wallet.account.address !== account ||
        (await wallet.getChainId()) !== arbitrum.id ||
        (await wallet.getAddresses())[0] !== account
      ) {
        setTx({ status: 'accountChanged' });
        return;
      }
      if (!canSubmitReview(review, Date.now())) {
        setTx({ status: 'expired' });
        return;
      }
      if (generation !== reviewGeneration.current) {
        setTx({ status: 'cancelled' });
        return;
      }
      // Once the wallet has the request, follow its outcome even with the dialog closed.
      hash = await wallet.sendTransaction({ account, chain: arbitrum, ...plan.request });
      setTx({ status: 'pending', hash });
      let replaced = false;
      const receipt = await client.waitForTransactionReceipt({
        hash,
        timeout: 120_000,
        onReplaced: ({ reason, transaction }) => {
          replaced = reason !== 'repriced';
          hash = transaction.hash;
          setTx({ status: 'pending', hash });
        },
      });
      if (replaced || receipt.status !== 'success') {
        setTx({ status: replaced ? 'cancelled' : 'failed', hash });
        return;
      }
      setTx({
        status: plan.approval ? 'approved' : 'success',
        hash: receipt.transactionHash,
        amounts: plan.approval ? undefined : decodeCstSwap(receipt.logs, review.input),
      });
      if (plan.approval) {
        // Never auto-sign the next step. Re-read permissions and estimate its cost.
        setReview(canSubmitReview(review, Date.now()) ? review : null);
        void step.refetch();
      }
      for (const key of ['cstSwapBalances', 'userBalance', 'cstSwapQuote', 'cstPrice']) {
        void cache.invalidateQueries({ queryKey: [key] });
      }
    } catch (error) {
      setTx({ status: hash ? 'unknown' : isUserRejection(error) ? 'cancelled' : 'failed', hash });
    } finally {
      inFlight.current = false;
    }
  }

  return {
    preview,
    network,
    account,
    input,
    output,
    amountIn,
    raw,
    edit,
    slippage,
    setSlippage,
    current,
    expired,
    remainingMs,
    balances,
    review,
    startReview,
    refresh,
    changed,
    step,
    tx,
    busy,
    complete,
    submit,
    quoteFailed: quoteReady && quote.isError,
    quoting: !!amountIn && !review && !complete && (!quoteReady || quote.isFetching),
  };
}
