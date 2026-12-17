import { WalletResultsPage } from '@/components/cycle-history/results/WalletResultsPage';
import { WalletResultStrip } from '@/components/cycle-history/results/WalletResultStrip';
import {
  buildWalletResults,
  type ResultAllocation,
  type ResultDeposit,
} from '@/lib/cycle-history/results';

import { fireEvent, render, screen, within } from '@/test-utils';

const account = '0x1111111111111111111111111111111111111111';
const other = '0x2222222222222222222222222222222222222222';
const mockRead = jest.fn();
const mockPush = jest.fn();
const mockCredits = jest.fn();
const mockAccount = jest.fn();
const mockRefresh = jest.fn();
const mockCycles = jest.fn();
jest.mock('next/navigation', () => ({
  usePathname: () => '/my-results',
  useRouter: () => ({ push: mockPush }),
}));
jest.mock('@/hooks/web3', () => ({ useActiveWeb3React: () => ({ account: mockAccount() }) }));
jest.mock('@/hooks/useWalletResults', () => ({ useWalletResults: (a: unknown) => mockRead(a) }));
jest.mock('@/hooks/useCycleCredits', () => ({ useCycleCredits: () => mockCredits() }));
jest.mock('@/hooks/useHistoricalGestures', () => ({
  useHistoricalGestures: () => ({
    data: [{ TimeStamp: 5, BidderAddr: account, GestureType: 2, BidPosition: 1 }],
  }),
}));
jest.mock('@/hooks/useApiQuery', () => ({
  useRoundList: () => ({
    data: mockCycles(),
    refetch: jest.fn(),
  }),
}));
jest.mock('@/components/cycle-history/RecordPortrait', () => ({ RecordPortrait: () => null }));
jest.mock('@/components/winnings/useSignatureIndex', () => ({
  useSignatureIndex: () => ({ get: () => null }),
}));

const cycles = [0, 1].map((cycle) => ({
  cycle,
  isFinalizer: false,
  deadline: 100,
  mainTokens: [1],
  attachmentNfts: 0,
  attachmentTokens: 0,
}));
const stellar: ResultAllocation = { cycle: 0, index: 0, track: 'stellar', ethWei: 10n ** 18n };
const anchor: ResultAllocation = {
  cycle: 0,
  index: 0,
  track: 'anchor',
  ethWei: 10n ** 16n,
  pendingWei: 10n ** 16n,
  anchorCount: 3,
};
const held: ResultDeposit = {
  cycle: 0,
  index: 0,
  track: 'stellar',
  ethWei: 10n ** 18n,
  retrieved: false,
  otherRecipient: false,
};
const setData = (allocations: ResultAllocation[], deposits: ResultDeposit[] | null = []) =>
  mockRead.mockReturnValue({
    data: buildWalletResults(cycles, allocations, deposits, []),
    refetch: mockRefresh,
  });

beforeEach(() => {
  jest.clearAllMocks();
  mockCycles.mockReturnValue([
    { RoundNum: 0, TimeStamp: 99 },
    { RoundNum: 1, TimeStamp: 699 },
  ]);
  mockAccount.mockReturnValue(account);
  mockCredits.mockReturnValue({ status: 'ready', wei: 3n * 10n ** 18n });
  setData([stellar, anchor], [held]);
});

it('shows the connected wallet automatically, with separate retrieval actions and no address in the cycle links', () => {
  render(<WalletResultsPage cycleParam="0" />);
  expect(screen.getByText('myPages.results.connected')).toBeVisible();
  expect(screen.getByText('myPages.results.viaBoth')).toBeVisible();
  expect(screen.getByRole('link', { name: 'nav.routes.myAllocations.label' })).toHaveAttribute(
    'href',
    '/my-allocations',
  );
  expect(screen.getByRole('link', { name: 'nav.routes.myAnchors.label' })).toHaveAttribute(
    'href',
    '/my-anchors',
  );
  expect(screen.getByText('myPages.results.anchorNote')).toBeVisible();
  expect(screen.getByText('myPages.results.expired')).toBeVisible();
  const nav = screen.getByRole('navigation', { name: 'myPages.results.all' });
  expect(within(nav).getByRole('link', { name: /cycle=1/ })).toHaveAttribute(
    'href',
    '/my-results?cycle=1',
  );
  expect(screen.getByText('myPages.results.creditNote')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'myPages.results.refresh' }));
  expect(mockRefresh).toHaveBeenCalledTimes(1);
});

it('keeps a public lookup when switching cycles and hides actions for another wallet', () => {
  render(<WalletResultsPage cycleParam="0" addressParam={other} />);
  expect(mockRead).toHaveBeenCalledWith(other);
  expect(screen.getByText('myPages.results.public')).toBeVisible();
  expect(
    screen
      .getAllByRole('link', { name: 'allocation.finalized.links.viewCycle(cycle=0)' })
      .every((a) => a.getAttribute('href') === '/allocation/0?wallet=' + other),
  ).toBe(true);
  expect(screen.queryByRole('link', { name: 'nav.routes.myAllocations.label' })).toBeNull();
  expect(screen.queryByRole('link', { name: 'nav.routes.myAnchors.label' })).toBeNull();
  const nav = screen.getByRole('navigation', { name: 'myPages.results.all' });
  expect(within(nav).getByRole('link', { name: /cycle=1/ })).toHaveAttribute(
    'href',
    '/my-results?cycle=1&address=' + other,
  );
});

it('shows a separate Participation CST outcome when no final allocation was recorded', () => {
  render(<WalletResultsPage />);
  expect(screen.getByText('myPages.results.creditOnly')).toBeVisible();
  expect(screen.getByText('myPages.results.checked')).toBeVisible();
  expect(screen.getByText('myPages.results.complete')).toBeVisible();
  expect(screen.getByText('myPages.results.count(count=1,total=2)')).toBeVisible();
});

it('does not attribute missing participation or retrieval history to a zero balance', () => {
  setData([stellar], null);
  mockCredits.mockReturnValue({ status: 'unknown' });
  render(<WalletResultsPage cycleParam="0" />);
  expect(screen.getAllByText('myPages.results.unknown').length).toBeGreaterThan(0);
  expect(screen.queryByText('myPages.results.complete')).toBeNull();
  expect(screen.getByText(/myPages.shared.unavailable/)).toBeVisible();
  expect(screen.getByText('tables.recipientHistory.sources.stellarSelection')).toBeVisible();
});

it('checks public addresses without a connection and rejects malformed input', () => {
  mockAccount.mockReturnValue(null);
  render(<WalletResultsPage cycleParam="0" />);
  const input = screen.getByRole('textbox');
  fireEvent.change(input, { target: { value: '0xabc' } });
  fireEvent.click(screen.getByRole('button', { name: 'myPages.allocations.lookup.submit' }));
  expect(input).toHaveAttribute('aria-invalid', 'true');
  expect(mockPush).not.toHaveBeenCalled();
  fireEvent.change(input, { target: { value: other } });
  fireEvent.click(screen.getByRole('button', { name: 'myPages.allocations.lookup.submit' }));
  expect(mockPush).toHaveBeenCalledWith('/my-results?cycle=0&address=' + other);
});

it('does not silently substitute the connected wallet for an invalid lookup', () => {
  render(<WalletResultsPage addressParam="invalid" />);
  expect(mockRead).toHaveBeenCalledWith(null);
  expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  expect(screen.queryByText('myPages.results.connected')).toBeNull();
});

it('avoids a false negative while loading, on failure or for a cycle not yet indexed', () => {
  mockRead.mockReturnValue({ isPending: true });
  const { rerender } = render(<WalletResultsPage />);
  expect(screen.getByText('common.status.loadingEllipsis')).toBeVisible();
  expect(screen.queryByText('myPages.results.none')).toBeNull();
  mockRead.mockReturnValue({ isError: true, refetch: mockRefresh });
  rerender(<WalletResultsPage />);
  expect(screen.getByText('myPages.results.failed')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
  expect(mockRefresh).toHaveBeenCalled();
  setData([]);
  rerender(<WalletResultsPage cycleParam="99" />);
  expect(screen.getByText('allocation.missingCycle.unknown.title(cycle=99)')).toBeVisible();
});

it('distinguishes the disconnected archive, cycle lookup, and connected quick result', () => {
  mockAccount.mockReturnValue(null);
  const { rerender } = render(<WalletResultStrip cycle={0} compact />);
  expect(screen.queryByRole('link')).toBeNull();
  rerender(<WalletResultStrip cycle={0} />);
  expect(screen.getByRole('link')).toHaveAttribute('href', '/my-results?cycle=0');
  mockAccount.mockReturnValue(account);
  rerender(<WalletResultStrip cycle={0} compact />);
  expect(screen.getByText('myPages.results.pending')).toBeVisible();
});

it('distinguishes a mixed allocation total from ETH ready and ETH held in anchors', () => {
  render(<WalletResultStrip cycle={0} />);
  const amountBeside = (key: string) =>
    screen.getByText('myPages.results.' + key).parentElement?.querySelector('data')?.value;
  expect(Number(amountBeside('allocated'))).toBe(1.01);
  expect(Number(amountBeside('pending'))).toBe(1);
  expect(Number(amountBeside('held'))).toBe(0.01);
});

it('keeps an explicit lookup address on the return path and gives it precedence over a connected wallet', () => {
  const { rerender } = render(<WalletResultStrip cycle={0} publicAddress={other} />);
  expect(mockRead).toHaveBeenCalledWith(other);
  expect(screen.getByRole('link')).toHaveAttribute('href', '/my-results?cycle=0&address=' + other);
  rerender(<WalletResultStrip cycle={0} />);
  expect(mockRead).toHaveBeenLastCalledWith(account);
  expect(screen.getByRole('link')).toHaveAttribute('href', '/my-results?cycle=0');
});

it('refuses duplicate cycle entries rather than double-counting one in all-cycle totals', () => {
  mockCycles.mockReturnValue([
    { RoundNum: 0, TimeStamp: 99 },
    { RoundNum: 0, TimeStamp: 99 },
  ]);
  render(<WalletResultsPage />);
  expect(screen.getByText('myPages.results.failed')).toBeVisible();
  expect(screen.queryByText('myPages.results.all')).toBeNull();
});
it('preserves pending assets and the deadline when another attachment read is missing', () => {
  const data = buildWalletResults(
    [{ ...cycles[0]!, isFinalizer: true, attachmentNfts: 1, attachmentTokens: 1 }, cycles[1]!],
    [{ cycle: 0, track: 'signature', tokenId: 1, index: 0 }],
    [],
    [{ cycle: 0, address: other, tokenId: 88, pending: true, otherRecipient: false }],
  );
  mockRead.mockReturnValue({ data });
  render(<WalletResultsPage cycleParam="0" />);
  expect(screen.getByText('myPages.results.expired')).toBeVisible();
  expect(screen.getByText('myPages.results.pending', { selector: 'strong' })).toBeVisible();
  expect(screen.getAllByText('myPages.results.unknown').length).toBeGreaterThan(0);
  expect(screen.queryByText('myPages.results.complete')).toBeNull();
});
it('keeps the selected earlier cycle in the four-slot selector while listing every cycle once below', () => {
  const many = Array.from({ length: 9 }, (_, cycle) => ({ ...cycles[0]!, cycle }));
  mockCycles.mockReturnValue(
    many.map(({ cycle }) => ({ RoundNum: cycle, TimeStamp: 100 + cycle })),
  );
  mockRead.mockReturnValue({ data: buildWalletResults(many, [stellar], [held], []) });
  render(<WalletResultsPage cycleParam="2" />);
  const choices = within(screen.getByRole('navigation', { name: 'myPages.results.all' }));
  expect(choices.getAllByRole('link')).toHaveLength(4);
  expect(choices.getByRole('link', { name: /cycle=2/ })).toHaveAttribute('aria-current', 'page');
  expect(screen.getByText('myPages.results.count(count=1,total=9)')).toBeVisible();
  expect(screen.getByText('myPages.shared.cycleNumber(cycle=8)')).toBeVisible();
});
it('does not place a connected address in cycle or role links, and keeps a public address pinned when accounts change', () => {
  const role: ResultAllocation = { cycle: 0, track: 'endurance', index: 0, tokenId: 55 };
  setData([role]);
  const { rerender } = render(<WalletResultsPage cycleParam="0" />);
  expect(screen.getByText('myPages.results.timeline')).toHaveAttribute(
    'href',
    '/allocation/0?moment=endurance#timeline',
  );
  rerender(<WalletResultsPage cycleParam="0" addressParam={other} />);
  expect(screen.getByText('myPages.results.timeline')).toHaveAttribute(
    'href',
    '/allocation/0?moment=endurance&wallet=' + other + '#timeline',
  );
  mockAccount.mockReturnValue(null);
  rerender(<WalletResultsPage cycleParam="0" addressParam={other} />);
  expect(mockRead).toHaveBeenLastCalledWith(other);
  expect(screen.getByText('myPages.results.public')).toBeVisible();
});

it('keeps amounts collected by another wallet out of sent totals and the completed indicator', () => {
  setData([stellar, anchor], [{ ...held, retrieved: true, otherRecipient: true }]);
  render(<WalletResultsPage cycleParam="0" />);
  expect(screen.queryByText('myPages.results.sent')).toBeNull();
  expect(screen.getAllByText(/myPages.results.other/).length).toBeGreaterThan(0);
  expect(screen.queryByRole('link', { name: 'nav.routes.myAllocations.label' })).toBeNull();
});

it('keeps the direct part visible if another allocation’s deposit could not be checked', () => {
  setData([stellar, { ...anchor, pendingWei: 0n }], null);
  render(<WalletResultsPage cycleParam="0" />);
  const received = screen.getByText('myPages.results.sent').parentElement!;
  expect(received.querySelector('data')?.value).toBe('0.01');
  expect(screen.getAllByText('myPages.results.unknown').length).toBeGreaterThan(0);
  expect(screen.queryByText('myPages.results.complete')).toBeNull();
});

it('points to a different cycle with a pending item even on an empty result', () => {
  render(<WalletResultsPage cycleParam="1" addressParam={other} />);
  const link = screen.getByRole('link', {
    name: /myPages.results.pending · myPages.shared.cycleNumber/,
  });
  expect(link).toHaveAttribute('href', '/my-results?cycle=0&address=' + other);
});
