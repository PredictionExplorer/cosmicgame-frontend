export const CST_TOKEN_ADDRESS_ARBITRUM = '0xAD91843e6A58Ba560F577E676986AFb1dba6FBA0';

export const CST_UNISWAP_SWAP_URL = `https://app.uniswap.org/swap?chain=arbitrum&inputCurrency=NATIVE&outputCurrency=${CST_TOKEN_ADDRESS_ARBITRUM}`;

/**
 * Uniswap v4's PoolManager on Arbitrum One. One contract holds the liquidity
 * of every v4 pool, the CST/ETH pool included (config/geckoterminal), so its
 * CST balance is the pool's liquidity, never a participant's holding.
 */
export const UNISWAP_V4_POOL_MANAGER_ARBITRUM = '0x360E68faCcca8cA495c1B759Fd9EEe466db9FB32';

// Arbitrum One deployments, including Universal Router 2.1.2.
// https://developers.uniswap.org/docs/protocols/v4/deployments#arbitrum-one-42161
export const UNISWAP_V4_QUOTER_ARBITRUM = '0x8928074CA1b241D8Ec02815881c1Af11E8bC5219';
export const UNISWAP_V4_STATE_VIEW_ARBITRUM = '0x76Fd297e2D437cd7f76d50F01AfE6160f86e9990';
export const UNIVERSAL_ROUTER_ARBITRUM = '0x2d01411773c8C24805306E89A41F7855C3c4Fe65';
export const PERMIT2_ARBITRUM = '0x000000000022D473030F116dDEE9F6B43aC78BA3';

/** keccak256(abi.encode(poolKey)) for the native ETH/CST pool listed on GeckoTerminal. */
export const CST_POOL_ID = '0xe9a78d2e24d354522ca61548fca0dd528c823e29b5f21089c8d3f23588699b3d';
export const CST_POOL_KEY = {
  currency0: '0x0000000000000000000000000000000000000000',
  currency1: CST_TOKEN_ADDRESS_ARBITRUM,
  fee: 100,
  tickSpacing: 1,
  hooks: '0x0000000000000000000000000000000000000000',
} as const;
