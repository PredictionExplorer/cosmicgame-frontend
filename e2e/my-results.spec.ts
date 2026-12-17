import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

import myPages from '../messages/en/myPages.json';
import zhResults from '../messages/zh/myPages.json';

import { getPageOverflow } from './mobile-audit-helpers';
import { mockSprint4Api, SPRINT4_MOCK_ADDRESS, SPRINT4_MOCK_RECIPIENT } from './zh-sprint4-helpers';

// The address used by the UX scenario has no gestures in either cycle. It
// received only an Anchor Distribution in Cycle 1, and nothing in Cycle 0.
const holder = SPRINT4_MOCK_ADDRESS;
const signer = SPRINT4_MOCK_RECIPIENT;
const cycles = [1, 0];

// The richer fixture has one settled cycle with three titles and one with
// two distinct ETH selections, one of which has already been retrieved.
// lexicon-allow-start: v2 allocation and deposit wire records.
function mixedHistory(address: string) {
  const credit = '1000000000000000000000';
  const direct = { round: 0, winnerAddress: address, winnerIndex: 0 };
  const selection = { round: 1, winnerAddress: address, winnerIndex: 0 };
  const chrono = '400000000000000000';
  const ready = '250000000000000000';
  const retrieved = '100000000000000000';
  const withdrawal = { beneficiaryAddress: address };
  return {
    allocations: [
      { ...direct, type: 'mainPrizeEth', ethAmountWei: '1000000000000000000' },
      { ...direct, type: 'mainPrizeCst', cstAmountWei: credit },
      { ...direct, type: 'mainPrizeNft', nftTokenId: 0 },
      { ...direct, type: 'chronoWarriorEth', ethAmountWei: chrono },
      { ...direct, type: 'chronoWarriorCst', cstAmountWei: credit },
      { ...direct, type: 'chronoWarriorNft', nftTokenId: 1 },
      { ...direct, type: 'enduranceChampionCst', cstAmountWei: credit },
      { ...direct, type: 'enduranceChampionNft', nftTokenId: 2 },
      { ...selection, type: 'bidderRaffleEth', ethAmountWei: ready },
      { ...selection, winnerIndex: 1, type: 'bidderRaffleEth', ethAmountWei: retrieved },
      { ...selection, type: 'bidderRaffleNft', nftTokenId: 8 },
      { ...selection, type: 'bidderRaffleCst', cstAmountWei: credit },
      { ...selection, type: 'randomWalkStakerRaffleNft', nftTokenId: 9 },
      { ...selection, type: 'randomWalkStakerRaffleCst', cstAmountWei: credit },
    ],
    deposits: [
      {
        round: 0,
        source: 'chronoWarrior',
        winnerIndex: 0,
        ethAmountWei: chrono,
        claimed: true,
        withdrawal,
      },
      { round: 1, source: 'raffle', winnerIndex: 0, ethAmountWei: ready, claimed: false },
      {
        round: 1,
        source: 'raffle',
        winnerIndex: 1,
        ethAmountWei: retrieved,
        claimed: true,
        withdrawal,
      },
    ],
  };
}
// lexicon-allow-end

type Scenario = { incomplete?: boolean; mixedFor?: string };

async function mockResults(page: Page, { incomplete = false, mixedFor }: Scenario = {}) {
  await mockSprint4Api(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const wallet = mixedFor ?? holder;
  const mixed = mixedFor ? mixedHistory(mixedFor) : null;
  const actors = (cycle: number) => {
    if (!mixed) return [signer, signer];
    return cycle === 0 ? [wallet, signer, wallet] : [signer, wallet, wallet, signer];
  };
  // lexicon-allow-start: v1 cycle records and v2 wallet responses use the indexer's wire keys.
  const tx = (cycle: number, event: number) => ({
    EvtLogId: cycle * 10 + event,
    BlockNum: 100 + cycle * 10 + event,
    TxId: cycle * 10 + event,
    TxHash: '0x' + String(cycle * 10 + event).padStart(64, '0'),
    TimeStamp: 1_780_000_000 + cycle * 10_000 + event * 300,
  });
  const gestures = (cycle: number) =>
    actors(cycle).map((address, index) => ({
      Tx: tx(cycle, index + 1),
      RoundNum: cycle,
      BidPosition: index + 1,
      BidderAddr: address,
      GestureType: 0,
      EthPriceEth: 0.1,
    }));
  const records = cycles.map((cycle) => ({
    RoundNum: cycle,
    ClaimPrizeTx: { Tx: tx(cycle, actors(cycle).length + 1) },
    MainPrize: {
      WinnerAddr: actors(cycle).at(-1)!,
      EthAmountEth: 1,
      NftTokenId: cycle * 5,
      CstAmountEth: 1_000,
    },
    ...(mixed &&
      cycle === 0 && {
        ChronoWarrior: {
          WinnerAddr: wallet,
          NftTokenId: 1,
          EthAmountEth: 0.4,
          CstAmountEth: 1_000,
        },
        EnduranceChampion: { WinnerAddr: wallet, NftTokenId: 2, CstAmountEth: 1_000 },
      }),
    RoundStats: { TotalBids: actors(cycle).length, TotalDonatedNFTs: 0 },
    StakingDeposit: {
      StakingDepositAmountEth: cycle ? 0.125 : 0,
      StakingPerTokenEth: cycle ? 0.125 : 0,
      StakingNumStakedTokens: cycle,
    },
  }));
  await page.route('**/api/cosmicgame/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path.includes('/rounds/list/')) return route.fulfill({ json: { Rounds: records } });
    for (const record of records) {
      const id = record.RoundNum;
      if (path.endsWith('/rounds/info/' + id))
        return route.fulfill({ json: { RoundInfo: record } });
      const events = gestures(id);
      const event = events.find((row) => path.endsWith('/bid/info/' + row.Tx.EvtLogId));
      if (event) return route.fulfill({ json: { GestureInfo: event } });
      if (path.includes('/bid/list/by_round/' + id + '/'))
        return route.fulfill({ json: { BidsByRound: events } });
      if (path.endsWith('/staking/cst/rewards/by_round/' + id))
        return route.fulfill({
          json: {
            Rewards: id
              ? [
                  {
                    Tx: record.ClaimPrizeTx.Tx,
                    StakerAddr: wallet,
                    StakerNumStakedNFTs: 1,
                    StakerAmountEth: 0.125,
                  },
                ]
              : [],
          },
        });
    }
    return route.fallback();
  });
  await page.route('**/api/v2/cosmicgame/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    const answer = (data: unknown[]) => route.fulfill({ json: { data, meta: { limit: 200 } } });
    if (path.endsWith('/rounds'))
      return answer(
        records.map((record) => ({
          round: record.RoundNum,
          status: 'completed',
          donatedNftCount: 0,
          erc20DonationCount: 0,
          mainPrize: {
            winnerAddress: record.MainPrize.WinnerAddr,
            nftTokenId: record.MainPrize.NftTokenId,
            ethAmountWei: '1000000000000000000',
            cstAmountWei: '1000000000000000000000',
            secondaryPrizeClaimDeadline: '2099-01-01T00:00:00Z',
          },
        })),
      );
    if (path.endsWith('/users/' + wallet + '/prizes')) return answer(mixed?.allocations ?? []);
    if (path.endsWith('/users/' + wallet + '/raffle-eth-deposits'))
      return answer(mixed?.deposits ?? []);
    if (path.endsWith('/users/' + wallet + '/staking/cst/deposits')) {
      if (incomplete) return route.fulfill({ status: 503, json: {} });
      return answer([
        {
          round: 1,
          depositId: 23,
          rewardWei: '125000000000000000',
          pendingWei: '125000000000000000',
          claimedWei: '0',
          stakedNftCount: 1,
        },
      ]);
    }
    return route.fallback();
  });
  // lexicon-allow-end
}

test('looks up a public address from a cycle and keeps it through wallet history', async ({
  page,
}) => {
  await mockResults(page);
  await page.goto('/allocation', { waitUntil: 'domcontentloaded' });
  await page.locator('a[href="/allocation/1"]:visible').first().click();
  await page.locator('a[href="/my-results?cycle=1"]:visible').first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'My results' })).toBeVisible();
  const input = page.getByRole('textbox', { name: myPages.allocations.lookup.label });
  await input.fill('0x1234');
  await input.press('Enter');
  await expect(page.getByText(myPages.allocations.lookup.invalid)).toBeVisible();
  await input.fill(holder);
  await input.press('Enter');
  const nav = page.getByRole('navigation', { name: myPages.results.all });
  await expect(nav.getByRole('link', { name: /Cycle 1/ })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText(myPages.results.public, { exact: true })).toBeVisible();
  const source = page.locator('summary').filter({ hasText: 'Anchor Distribution' });
  await expect(source).toContainText('0.125');
  await source.click();
  await expect(
    page.locator('details[open]').getByText('0.125 ETH', { exact: true }).first(),
  ).toBeVisible();
  await nav.getByRole('link', { name: /Cycle 0/ }).click();
  await expect(page.getByRole('heading', { name: 'Cycle 0', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: myPages.results.checked })).toBeVisible();
  await expect(nav.getByRole('link', { name: /Cycle 0/ })).toContainText(myPages.results.none);
  await nav.getByRole('link', { name: /Cycle 1/ }).click();
  await expect(nav.getByRole('link', { name: /Cycle 1/ })).toHaveAttribute('aria-current', 'page');
  await page.getByRole('link', { name: myPages.results.history }).click();
  await expect(page).toHaveURL(
    new RegExp('/allocation\\?address=' + holder + '&cycle=1#participant$'),
  );
  const participant = page.locator('#participant');
  await expect(participant.getByText('Anchor Distribution', { exact: true })).toBeVisible();
  await participant.getByRole('link', { name: 'My results' }).click();
  await expect(source).toContainText('0.125');
});

test('a gesture returns to its position in the cycle replay by event ID', async ({ page }) => {
  await mockResults(page);
  await page.goto('/gesture/12');
  const back = page.getByRole('link', { name: 'All gestures in Cycle 1' });
  await expect(back).toHaveAttribute('href', '/allocation/1?gesture=12#timeline');
  await back.click();
  const timeline = page.locator('#timeline');
  await expect(timeline.getByRole('heading', { name: 'Gesture 2 of 2' })).toBeVisible();
  await timeline.getByRole('button', { name: 'Previous gesture' }).click();
  await expect(timeline.getByRole('heading', { name: 'Gesture 1 of 2' })).toBeVisible();
  await timeline.locator('summary').filter({ hasText: 'Exact details' }).click();
  await timeline.locator('a[href="/gesture/11"]').click();
  await expect(page).toHaveURL(/\/gesture\/11$/);
  await expect(back).toHaveAttribute('href', '/allocation/1?gesture=11#timeline');
});

test('a missing distribution ledger never reads as no allocation', async ({ page }) => {
  await mockResults(page, { incomplete: true });
  await page.goto('/my-results?cycle=1&address=' + holder);
  await expect(page.getByRole('heading', { name: myPages.results.failed })).toBeVisible();
  await expect(page.getByText(myPages.results.none)).toHaveCount(0);
});

test('a connected wallet can check anchor-only results without exposing an address in the URL', async ({
  page,
}) => {
  await mockResults(page);
  await page.goto('/my-results?cycle=1&uxScenario=live-mid-cycle');
  await expect(page.getByText(myPages.results.connected, { exact: true })).toBeVisible();
  await expect(page.locator('summary').filter({ hasText: 'Anchor Distribution' })).toContainText(
    '0.125',
  );
  await expect(
    page
      .getByRole('navigation', { name: myPages.results.all })
      .getByRole('link', { name: /Cycle 0/ }),
  ).toHaveAttribute('href', '/my-results?cycle=0');
});

test('traces an anchor-only recipient and follows the same lookup into a neighbouring cycle', async ({
  page,
}) => {
  await mockResults(page);
  await page.goto('/allocation');
  await page.getByRole('button', { name: 'Trace a wallet' }).click();
  const selector = page.getByRole('combobox', { name: 'Trace a wallet' });
  await selector.selectOption(holder);
  const strip = page.locator('a[href="/my-results?cycle=1&address=' + holder + '"]');
  await expect(strip).toContainText(myPages.results.held);
  await page
    .locator('a[href="/allocation/1?wallet=' + holder + '"]')
    .first()
    .click();
  await expect(strip).toContainText('0.125');
  await expect(page.getByRole('link', { name: 'Replay cycle' })).toHaveAttribute(
    'href',
    '/allocation/1?view=replay&wallet=' + holder + '#timeline',
  );
  await page
    .locator('a[href="/allocation/0?wallet=' + holder + '"]')
    .first()
    .click();
  await expect(page.locator('a[href="/my-results?cycle=0&address=' + holder + '"]')).toContainText(
    myPages.results.none,
  );
});

test('can paste an address and clear its trace in cycle history', async ({ page }) => {
  await mockResults(page);
  await page.goto('/allocation');
  await page.getByRole('button', { name: 'Trace a wallet' }).click();
  const input = page.getByRole('textbox', { name: myPages.allocations.lookup.label });
  await input.fill('0x123');
  await input.press('Enter');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await input.fill(holder);
  await input.press('Enter');
  const strip = page.locator('a[href="/my-results?cycle=1&address=' + holder + '"]');
  await expect(strip).toContainText(myPages.results.held);
  await page.getByRole('button', { name: 'Clear selection' }).click();
  await expect(strip).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Trace a wallet' })).toBeVisible();
});

async function expectNoHorizontalScroll(page: Page) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const { scrollWidth, viewportWidth } = await getPageOverflow(page);
  expect(scrollWidth, page.url()).toBeLessThanOrEqual(viewportWidth + 1);
}

const selectedCycle = (page: Page) => page.locator('section[aria-labelledby="result-cycle-title"]');
const demo = 'uxScenario=live-mid-cycle';

test('distinguishes the whole allocation, delivered assets, ready ETH and held ETH', async ({
  page,
}) => {
  await mockResults(page, { mixedFor: holder });
  await page.goto('/my-results?cycle=1&' + demo);
  const receipt = selectedCycle(page);
  await expect(receipt.getByText(myPages.results.viaBoth)).toBeVisible();
  const totals = receipt.locator('[aria-live="polite"]');
  await expect(totals.locator('data[value="0.475"]')).toHaveText(/0\.4750?\s*ETH/);
  await expect(totals.locator('data[value="2000"]')).toHaveText(/2,000\s*CST/);
  await expect(totals.getByText('2 NFTs', { exact: true })).toBeVisible();
  for (const [label, value] of [
    [myPages.results.sent, '0.1'],
    [myPages.results.pending, '0.25'],
    [myPages.results.held, '0.125'],
  ] as const) {
    const line = receipt.getByText(label, { exact: true }).locator('..');
    await expect(line.locator('data[value="' + value + '"]')).toBeVisible();
  }
  await expect(receipt.getByRole('link', { name: 'My allocations' })).toHaveAttribute(
    'href',
    '/my-allocations',
  );
  await expect(receipt.getByRole('link', { name: 'My anchors' })).toHaveAttribute(
    'href',
    '/my-anchors',
  );
  await expect(receipt.getByText(myPages.results.anchorNote)).toBeVisible();
  await expect(receipt.getByText(/Only this wallet can retrieve/)).toBeVisible();

  const grouping = (name: string) =>
    page.getByRole('heading', { level: 3, name, exact: true }).locator('..');
  const stellar = grouping(myPages.statistics.page.sections.gestureHistory);
  const anchors = grouping(myPages.statistics.page.sections.anchoring);
  await expect(stellar.locator('summary')).toContainText('ETH selections · 2');
  await stellar.locator('summary').click();
  await expect(stellar.getByText('0.35 ETH', { exact: true })).toBeVisible();
  await expect(stellar.getByText(/Retrieved ·/)).toContainText('0.1000');
  await expect(stellar.locator('a[href="/detail/8"]')).toBeVisible();
  await anchors.locator('summary').filter({ hasText: 'Anchored Selection' }).click();
  await expect(anchors.locator('a[href="/detail/9"]')).toBeVisible();
  await expect(anchors.locator('summary').filter({ hasText: 'Anchor Distribution' })).toContainText(
    '0.125',
  );
  await expectNoHorizontalScroll(page);

  const filters = page.getByRole('radiogroup', { name: myPages.results.all });
  const history = page.locator('#all-cycle-results');
  const settled = history.getByRole('link', { name: /Cycle 0/ });
  await expect(settled).toBeVisible();
  await filters.locator('label').filter({ hasText: myPages.results.outstanding }).click();
  await expect(filters.getByRole('radio', { name: myPages.results.outstanding })).toBeChecked();
  await expect(settled).toHaveCount(0);
  await expect(history.getByRole('link', { name: /Cycle 1/ })).toContainText(
    myPages.results.pending,
  );
  await filters.getByText(myPages.results.allCycles, { exact: true }).click();
  await expect(settled).toBeVisible();
});

test('keeps three roles and the exact retrieved amount after settlement', async ({ page }) => {
  await mockResults(page, { mixedFor: holder });
  await page.goto('/my-results?cycle=0&' + demo);
  const receipt = selectedCycle(page);
  await expect(receipt.getByText(myPages.results.complete)).toBeVisible();
  const totals = receipt.locator('[aria-live="polite"]');
  await expect(totals.locator('data[value="1.4"]')).toBeVisible();
  await expect(totals.locator('data[value="3000"]')).toBeVisible();
  await expect(totals.getByText('3 NFTs', { exact: true })).toBeVisible();
  await expect(receipt.locator('a[href="/my-allocations"], a[href="/my-anchors"]')).toHaveCount(0);
  const titles = page
    .getByRole('heading', { level: 3, name: myPages.statistics.titles.label, exact: true })
    .locator('..');
  await expect(titles.locator('summary')).toHaveCount(3);
  for (const [title, token, moment] of [
    ['Signature Allocation', 0, 'finish'],
    ['Chrono-Warrior', 1, 'chrono'],
    ['Endurance Champion', 2, 'endurance'],
  ] as const) {
    const source = titles.locator('details').filter({ hasText: title });
    await source.locator('summary').click();
    await expect(source.locator('a[href="/detail/' + token + '"]')).toBeVisible();
    await expect(source.getByRole('link', { name: myPages.results.timeline })).toHaveAttribute(
      'href',
      '/allocation/0?moment=' + moment + '#timeline',
    );
  }
  const chrono = titles.locator('details').filter({ hasText: 'Chrono-Warrior' });
  await expect(chrono.getByText(/Retrieved ·/)).toContainText('0.4000');
  await expectNoHorizontalScroll(page);
  await chrono.getByRole('link', { name: myPages.results.timeline }).click();
  await expect(page.getByTestId('recipient-card-chrono')).toContainText('0.4000');
  await expect(
    page.locator('#timeline').getByRole('heading', { name: /Gesture 1 of 3/ }),
  ).toBeVisible();
});

test('a public address stays read-only even when another wallet is connected', async ({ page }) => {
  const guest = '0x7777777777777777777777777777777777777777';
  await mockResults(page, { mixedFor: guest });
  await page.goto('/my-results?cycle=1&address=' + guest + '&' + demo);
  const receipt = selectedCycle(page);
  await expect(receipt.getByText(myPages.results.viaBoth)).toBeVisible();
  await expect(receipt.getByText(/A different wallet is connected/)).toBeVisible();
  await expect(page.getByRole('link', { name: myPages.results.useMine })).toHaveAttribute(
    'href',
    '/my-results?cycle=1',
  );
  await expect(receipt.locator('a[href="/my-allocations"], a[href="/my-anchors"]')).toHaveCount(0);
  await expect(receipt.getByRole('link', { name: 'View Cycle 1' })).toHaveAttribute(
    'href',
    '/allocation/1?wallet=' + guest,
  );
  await page.getByRole('button', { name: myPages.results.change }).click();
  await expect(page.getByRole('textbox', { name: myPages.allocations.lookup.label })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test('a translated public receipt preserves the selected wallet and locale', async ({ page }) => {
  await mockResults(page, { mixedFor: holder });
  await page.goto('/zh/my-results?cycle=1&address=' + holder);
  const receipt = selectedCycle(page);
  await expect(page.locator('html')).toHaveAttribute('lang', 'zh');
  await expect(page.getByRole('heading', { level: 1, name: '我的结果' })).toBeVisible();
  await expect(receipt.getByText(zhResults.results.viaBoth)).toBeVisible();
  await expect(receipt.getByText(zhResults.results.held, { exact: true })).toBeVisible();
  await expect(receipt.getByRole('button', { name: /连接钱包/ })).toBeVisible();
  await expect(receipt.locator('a[href*="/my-allocations"], a[href*="/my-anchors"]')).toHaveCount(
    0,
  );
  await expect(receipt.locator('a[href="/zh/allocation/1?wallet=' + holder + '"]')).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test('the populated results page has no serious or critical accessibility violations', async ({
  page,
}) => {
  await mockResults(page, { mixedFor: holder });
  await page.goto('/my-results?cycle=1&address=' + holder);
  const receipt = selectedCycle(page);
  await expect(receipt.getByText(myPages.results.viaBoth)).toBeVisible();
  await page.locator('summary').filter({ hasText: 'Stellar Selection' }).click();
  await expect(page.locator('a[href="/detail/8"]')).toBeVisible();
  const results = await new AxeBuilder({ page })
    .include('main')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const violations = results.violations.filter(
    (v) => v.impact === 'serious' || v.impact === 'critical',
  );
  expect(violations, JSON.stringify(violations, null, 2)).toEqual([]);
});

test('the cycle ledger finds an anchor recipient by part of their address and clears with Escape', async ({
  page,
}) => {
  await mockResults(page);
  await page.goto('/allocation/1');
  await page.getByRole('button', { name: 'All allocations for this cycle' }).click();
  const search = page.getByRole('textbox', { name: 'Find a recipient by address' });
  await expect(search).toBeFocused();
  await search.fill(holder.slice(-5));
  const profile = page
    .locator('#cycle-ledger')
    .locator('a[href*="address=' + holder + '"]')
    .filter({ visible: true })
    .first();
  await expect(profile).toBeVisible();
  await search.fill('abcdefabc');
  await expect(page.getByText('No matching recipient in these records')).toBeVisible();
  await search.press('Escape');
  await expect(profile).toBeVisible();
  await expectNoHorizontalScroll(page);
});
