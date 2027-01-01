#!/usr/bin/env tsx
/**
 * npx tsx scripts/test-cst-swap-fork.ts (requires Foundry's anvil).
 * Read Arbitrum One state, then sign with a fresh, in-memory wallet. Fund
 * and broadcast exclusively on a disposable loopback node on chain 31337.
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

import {
  createPublicClient,
  createTestClient,
  createWalletClient,
  erc20Abi,
  formatEther,
  http,
  keccak256,
  parseAbi,
  parseEther,
  parseTransaction,
  recoverTransactionAddress,
  type Address,
  type Hex,
} from 'viem';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { hardhat } from 'viem/chains';

import {
  CST_TOKEN_ADDRESS_ARBITRUM,
  PERMIT2_ARBITRUM,
  UNIVERSAL_ROUTER_ARBITRUM,
} from '@/config/uniswap';
import {
  cstApprovalRequest,
  cstSwapRequest,
  decodeCstSwap,
  getCstApproval,
  minimumOutput,
  quoteCstSwap,
  readSwapPool,
} from '@/lib/cstSwap';

async function checkSwaps(port: number) {
  const options = {
    chain: hardhat,
    transport: http(`http://127.0.0.1:${port}`, { fetchOptions: { redirect: 'error' } }),
    pollingInterval: 100,
  };
  const client = createPublicClient(options);
  async function assertLocalFork() {
    assert.equal(await client.getChainId(), 31337);
    assert.match(await client.request({ method: 'web3_clientVersion' }), /anvil/i);
  }
  await assertLocalFork();
  const wallet = createWalletClient({
    ...options,
    account: privateKeyToAccount(generatePrivateKey()),
  });
  const account = wallet.account.address;
  const fork = createTestClient({ ...options, mode: 'anvil' });
  await fork.setBalance({ address: account, value: parseEther('1') });
  const cstBalance = () =>
    client.readContract({
      address: CST_TOKEN_ADDRESS_ARBITRUM,
      abi: erc20Abi,
      functionName: 'balanceOf',
      args: [account],
    });
  const ethBalance = (address = account) => client.getBalance({ address });
  const tokenAllowance = () =>
    client.readContract({
      address: CST_TOKEN_ADDRESS_ARBITRUM,
      abi: erc20Abi,
      functionName: 'allowance',
      args: [account, PERMIT2_ARBITRUM],
    });
  const routerAllowance = () =>
    client.readContract({
      address: PERMIT2_ARBITRUM,
      abi: parseAbi([
        'function allowance(address,address,address) view returns (uint160,uint48,uint48)',
      ]),
      functionName: 'allowance',
      args: [account, CST_TOKEN_ADDRESS_ARBITRUM, UNIVERSAL_ROUTER_ARBITRUM],
    });
  let nonce = 0;
  let totalGasCost = 0n;
  const send = async (request: { to: Address; value: bigint; data: Hex }) => {
    await client.call({ account, ...request });
    const prepared = await wallet.prepareTransactionRequest(request);
    assert.equal(prepared.chainId, 31337);
    const serializedTransaction = await wallet.signTransaction(prepared);
    const signed = parseTransaction(serializedTransaction);
    assert.equal(signed.chainId, 31337);
    assert.equal(signed.nonce, nonce);
    assert.equal(signed.to?.toLowerCase(), request.to.toLowerCase());
    assert.equal(signed.value ?? 0n, request.value);
    assert.equal(signed.data, request.data);
    assert.equal(await recoverTransactionAddress({ serializedTransaction }), account);
    await assertLocalFork();
    const hash = await wallet.sendRawTransaction({ serializedTransaction });
    assert.equal(hash, keccak256(serializedTransaction));
    const receipt = await client.waitForTransactionReceipt({ hash, timeout: 30_000 });
    assert.equal(receipt.transactionHash, hash);
    assert.equal(receipt.from.toLowerCase(), account.toLowerCase());
    assert.equal(receipt.to?.toLowerCase(), request.to.toLowerCase());
    assert.equal(receipt.status, 'success');
    const gas = receipt.gasUsed * receipt.effectiveGasPrice;
    totalGasCost += gas;
    nonce++;
    return { gas, logs: receipt.logs };
  };

  const { number, timestamp } = await client.getBlock();
  const deadline = timestamp + 600n;
  const eth = parseEther('0.01');
  const start = await ethBalance();
  const routerBalance = await ethBalance(UNIVERSAL_ROUTER_ARBITRUM);
  assert.equal(await cstBalance(), 0n);
  assert.equal(await tokenAllowance(), 0n);
  assert.equal((await routerAllowance())[0], 0n);
  const pool = await readSwapPool(client, 'ETH');
  const cst = await quoteCstSwap(client, 'ETH', eth);
  const buy = cstSwapRequest({
    input: 'ETH',
    amountIn: eth,
    minimumOut: minimumOutput(cst, 50),
    deadline,
  });
  const purchase = await send(buy);
  assert.deepEqual(decodeCstSwap(purchase.logs, 'ETH'), { amountIn: eth, amountOut: cst });
  assert.equal(await ethBalance(), start - eth - purchase.gas);
  assert.equal(await cstBalance(), cst);
  assert.equal(await ethBalance(UNIVERSAL_ROUTER_ARBITRUM), routerBalance);

  for (const step of ['token', 'permit2'] as const) {
    assert.equal(await getCstApproval(client, account, cst, deadline), step);
    await send(cstApprovalRequest(step, cst, deadline));
    assert.equal(await tokenAllowance(), cst);
    const [allowed, expiration] = await routerAllowance();
    assert.equal(allowed, step === 'permit2' ? cst : 0n);
    assert.equal(expiration, step === 'permit2' ? Number(deadline) : 0);
    assert.equal(await cstBalance(), cst);
  }
  assert.equal(await getCstApproval(client, account, cst, deadline), null);
  assert.equal(await getCstApproval(client, account, cst, deadline + 1n), 'permit2');

  const received = await quoteCstSwap(client, 'CST', cst);
  const sell = {
    input: 'CST',
    amountIn: cst,
    minimumOut: minimumOutput(received, 50),
    deadline,
  } as const;
  for (const invalid of [{ minimumOut: received + 1n }, { deadline: timestamp - 1n }]) {
    await assert.rejects(
      client.call({ account, ...cstSwapRequest({ ...sell, ...invalid }) }),
      /revert/i,
    );
  }
  const before = await ethBalance();
  const sale = await send(cstSwapRequest(sell));
  assert.deepEqual(decodeCstSwap(sale.logs, 'CST'), { amountIn: cst, amountOut: received });
  assert.equal(await ethBalance(), before + received - sale.gas);
  assert.equal(await cstBalance(), 0n);
  assert.equal(await tokenAllowance(), 0n);
  assert.equal((await routerAllowance())[0], 0n);
  assert.equal(await client.getTransactionCount({ address: account }), 4);
  assert.equal(await ethBalance(), start - eth + received - totalGasCost);
  process.stdout.write(
    `Passed on a local fork of Arbitrum One block ${number} (${pool.feePpm} ppm).\n` +
      `Verified ${nonce} signed transactions on chain 31337. Both allowances returned to zero.\n` +
      `${formatEther(eth)} ETH → ${formatEther(cst)} CST → ${formatEther(received)} ETH before gas.\n`,
  );
}

async function main() {
  const node = spawn(
    'anvil',
    [
      '--fork-url',
      'https://arb1.arbitrum.io/rpc',
      '--host',
      '127.0.0.1',
      '--port',
      '0',
      '--no-cors',
      '--chain-id',
      '31337',
      '--accounts',
      '0',
      '--color',
      'never',
    ],
    { stdio: ['ignore', 'pipe', 'ignore'] },
  );
  const stop = () => node.kill();
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  try {
    // Consume only the actual port chosen by the OS.
    const port = await new Promise<number>((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error('Anvil startup timed out')),
        30_000,
      ).unref();
      node.once('error', reject);
      node.once('exit', () => {
        clearTimeout(timeout);
        reject(new Error('Anvil exited before opening a port. Check the Arbitrum RPC connection.'));
      });
      createInterface({ input: node.stdout }).on('line', (line: string) => {
        const match = /^Listening on 127\.0\.0\.1:(\d+)$/.exec(line);
        if (match) {
          clearTimeout(timeout);
          resolve(Number(match[1]));
        }
      });
    });
    await checkSwaps(port);
  } finally {
    stop();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
