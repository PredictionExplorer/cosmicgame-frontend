import { act, fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';

import type { GestureInfo, RoundInfo } from '@/services/api/types';

import { CycleExplorer } from '../CycleExplorer';
import { compose, paint } from '../painting';

const mockHistory = jest.fn();
const mockReduced = jest.fn();
let mockParams = new URLSearchParams();
jest.mock('next/navigation', () => ({ useSearchParams: () => mockParams }));
jest.mock('@/hooks/useHistoricalGestures', () => ({ useHistoricalGestures: () => mockHistory() }));
jest.mock('@/hooks/useApiQuery', () => ({
  useGestureInfo: () => ({ data: undefined }),
  useCSTList: () => ({
    data: [
      { TokenId: 96, Seed: 'ab' },
      { TokenId: 97, Seed: 'cd' },
    ],
  }),
}));
jest.mock('@/hooks/usePrefersReducedMotion', () => ({
  usePrefersReducedMotion: () => mockReduced(),
}));
jest.mock('@/components/ui/address-chip', () => ({
  AddressChip: ({ address, href }: { address: string; href: string }) => (
    <a href={href}>{address}</a>
  ),
}));

const A = '0x' + '1'.repeat(40),
  B = '0x' + '2'.repeat(40);
const gestures = [0, 100, 420, 420, 505, 605].map((offset, i) => ({
  RoundNum: 1,
  EvtLogId: 10 + i,
  BidPosition: i + 1,
  TimeStamp: 1000 + offset,
  TxHash: 'hash' + i,
  BidderAddr: i % 2 === 0 ? A : B,
  GestureType: i === 4 ? 2 : 0,
  PrizeTime: [1350, 1490, 1520, 1507, 1603, 1604][i],
  GestureCostEth: 0.1,
  CstCost: i === 4 ? 4 : undefined,
})) as GestureInfo[];
const cycle = {
  RoundNum: 1,
  TimeStamp: 1605,
  TxHash: 'hash5',
  RoundStats: { TotalBids: 6 },
} as RoundInfo;
const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const position = (position: number) =>
  expect(
    screen.getByText('gesture.rail.position(position=' + position + ',total=6)'),
  ).toBeVisible();

beforeEach(() => {
  mockParams = new URLSearchParams();
  mockHistory.mockReturnValue({ data: gestures });
  mockReduced.mockReturnValue(true);
});

it('restores a gesture link by event ID and steps through same-second events separately', () => {
  mockParams.set('gesture', '12');
  render(<CycleExplorer cycle={cycle} />);
  position(3);
  press('gesture.nav.next');
  position(4);
  expect(screen.getByRole('slider')).toHaveValue('420');
  press('gesture.nav.previous');
  position(3);
  expect(screen.getByRole('slider')).toHaveValue('420');
  expect(screen.getByRole('link', { name: A })).toHaveAttribute(
    'href',
    '/allocation?address=' + A + '&cycle=1#participant',
  );
});

it('distinguishes the Chrono threshold from the gesture and steps through a late finish', () => {
  mockParams.set('moment', 'chrono');
  render(<CycleExplorer cycle={cycle} />);
  position(2);
  expect(screen.getByRole('slider')).toHaveValue('100');
  fireEvent.click(screen.getAllByRole('button', { name: 'statistics.historyExplorer.chrono' })[0]!);
  expect(screen.getByRole('slider')).toHaveValue('401');
  expect(screen.getByText('statistics.historyExplorer.calculated')).toBeVisible();
  press('gesture.header.title(position=2)');
  expect(screen.getByRole('slider')).toHaveValue('100');
  press('statistics.historyExplorer.finish');
  position(6);
  expect(
    screen.getAllByText('statistics.historyExplorer.after(duration=2s)').length,
  ).toBeGreaterThan(0);
  expect(screen.getByText('statistics.historyExplorer.sameTransaction')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'gesture.nav.next' })).toBeDisabled();
});

it('restores replay without autoplay for reduced motion, offers play, pause and restart', () => {
  mockParams.set('view', 'replay');
  render(<CycleExplorer cycle={cycle} />);
  position(1);
  press('statistics.historyExplorer.play');
  press('statistics.historyExplorer.pause');
  fireEvent.change(screen.getByRole('slider'), { target: { value: '500' } });
  position(4);
  press('statistics.historyExplorer.restart');
  position(1);
  expect(screen.getByRole('button', { name: 'gesture.nav.previous' })).toBeDisabled();
});

it('cycles through a wallet’s gestures and switches projections without losing selection', () => {
  mockParams.set('address', B);
  render(<CycleExplorer cycle={cycle} />);
  position(2);
  press('statistics.historyExplorer.lane(address=' + B + ',count=3)');
  position(4);
  fireEvent.click(screen.getByRole('radio', { name: 'statistics.historyExplorer.portrait' }));
  position(4);
  press('tables.specialAllocation.finalCstGesture');
  position(5);
  expect(screen.getByText('gesture.method.cst')).toBeVisible();
});

it('does not offer replay on an unverifiable history and exposes a retry', () => {
  const retry = jest.fn();
  mockHistory.mockReturnValue({ isError: true, refetch: retry });
  render(<CycleExplorer cycle={cycle} />);
  expect(screen.queryByRole('slider')).toBeNull();
  press('Try again');
  expect(retry).toHaveBeenCalledTimes(1);
});

it('preserves one curve per gesture even at coincident times and renders a moving focus', () => {
  const scene = compose(gestures, cycle.TimeStamp, 1);
  expect(scene.threads).toHaveLength(6);
  expect(scene.threads[2]!.time).toBe(scene.threads[3]!.time);
  expect(scene.threads[2]!.order).not.toBe(scene.threads[3]!.order);
  const context = {
    moveTo: jest.fn(),
    lineTo: jest.fn(),
    clearRect: jest.fn(),
    setTransform: jest.fn(),
    stroke: jest.fn(),
    bezierCurveTo: jest.fn(),
    fill: jest.fn(),
    fillRect: jest.fn(),
    beginPath: jest.fn(),
    arc: jest.fn(),
    createRadialGradient: () => ({ addColorStop: jest.fn() }),
  };
  const canvas = {
    clientHeight: 200,
    clientWidth: 300,
    getContext: () => context,
  } as unknown as HTMLCanvasElement;
  paint(canvas, scene, { elapsed: 200, address: A });
  expect(context.bezierCurveTo).toHaveBeenCalledTimes(6);
  context.bezierCurveTo.mockClear();
  paint(canvas, scene, { index: 3, elapsed: 420, unfold: 1 });
  expect(context.bezierCurveTo).toHaveBeenCalledTimes(7);
  expect(context.bezierCurveTo.mock.calls.at(-1)).toEqual(context.bezierCurveTo.mock.calls[3]);
});

it('offers an accessible alternative to selecting curves with a pointer', async () => {
  const { container } = render(<CycleExplorer cycle={cycle} />);
  expect(await axe(container)).toHaveNoViolations();
  fireEvent.click(screen.getByRole('radio', { name: 'statistics.historyExplorer.wallets' }));
  expect(await axe(container)).toHaveNoViolations();
});

it('keeps an invalid gesture link explicit and never fabricates a last CST gesture', () => {
  mockHistory.mockReturnValue({ data: gestures.map((row) => ({ ...row, GestureType: 0 })) });
  mockParams.set('moment', 'cst');
  render(<CycleExplorer cycle={cycle} />);
  expect(screen.getByText('statistics.historyExplorer.unknown')).toBeVisible();
  expect(
    screen.queryByRole('button', { name: 'tables.specialAllocation.finalCstGesture' }),
  ).toBeNull();
  expect(screen.getByRole('slider')).toHaveValue('605');
});

it.each([undefined, A])(
  'reveals each Signature after playback and returns to the right results for %s',
  (wallet) => {
    if (wallet) mockParams.set('wallet', wallet);
    jest.useFakeTimers();
    try {
      const result = {
        ...cycle,
        WinnerAddr: B,
        TokenId: 95,
        TokenSeed: 'ef',
        NftTokenIds: [95, 96, 97],
        AmountEth: 1,
        CSTAmountEth: 1000,
      };
      const { container } = render(<CycleExplorer cycle={result} />);
      expect(container.querySelector('a[href="/detail/95"]')).toBeNull();
      press('statistics.historyExplorer.play');
      act(() => jest.advanceTimersByTime(45000));
      for (const href of [
        '/detail/95',
        '/detail/96',
        '/detail/97',
        '/my-results?cycle=1' + (wallet ? '&address=' + wallet : ''),
        '#cycle-collection',
      ]) {
        expect(container.querySelector('a[href="' + href + '"]')).toBeVisible();
      }
      expect(container.querySelector('[data-revealing=true]')).toBeNull();
      press('allocation.history.explore');
      expect(container.querySelector('a[href="/detail/95"]')).toBeNull();
      expect(screen.getByRole('slider')).toHaveValue('605');
    } finally {
      jest.useRealTimers();
    }
  },
);

it('steps with the keyboard and accepts an exact position, including simultaneous gestures', () => {
  render(<CycleExplorer cycle={cycle} />);
  const trigger = screen.getByTitle('statistics.historyExplorer.jump');
  fireEvent.keyDown(trigger, { key: 'Home' });
  position(1);
  fireEvent.keyDown(trigger, { key: 'ArrowRight' });
  position(2);
  fireEvent.click(trigger);
  const input = screen.getByRole('spinbutton');
  expect(input).toHaveFocus();
  fireEvent.change(input, { target: { value: '3' } });
  press('statistics.historyExplorer.jump');
  expect(trigger).toHaveFocus();
  expect(screen.getByText('statistics.historyExplorer.sameSecond')).toBeVisible();
  position(3);
  fireEvent.keyDown(trigger, { key: 'ArrowRight' });
  position(4);
  fireEvent.keyDown(trigger, { key: 'End' });
  position(6);
  fireEvent.click(trigger);
  fireEvent.keyDown(screen.getByRole('spinbutton'), { key: 'Escape' });
  expect(screen.queryByRole('spinbutton')).toBeNull();
});

it('copies the exact calculated second without disclosing a wallet lookup and verifies it on restore', async () => {
  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  const writeText = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  try {
    mockParams.set('gesture', '11');
    mockParams.set('at', '1401');
    const { rerender } = render(<CycleExplorer cycle={cycle} />);
    expect(screen.getByText(/historyExplorer.reignPassed/)).toBeVisible();
    expect(screen.getByText(/historyExplorer.between/)).toBeVisible();
    expect(screen.getByRole('slider')).toHaveValue('401');
    await act(async () => {
      press('allocation.details.share.copyLink');
    });
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/\?gesture=11&at=1401#timeline$/));
    mockParams.set('at', '1600');
    rerender(<CycleExplorer cycle={cycle} />);
    expect(screen.getByRole('slider')).toHaveValue('100');
    expect(screen.getByText(/historyExplorer.holdPassed/)).toBeVisible();
  } finally {
    if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard);
    else Reflect.deleteProperty(navigator, 'clipboard');
  }
});

it('pauses when the document is hidden and cycles through replay speeds', () => {
  const hidden = Object.getOwnPropertyDescriptor(document, 'hidden');
  try {
    render(<CycleExplorer cycle={cycle} />);
    press('statistics.historyExplorer.play');
    for (const speed of [1, 2, 4, 0.5])
      press('statistics.historyExplorer.speed(speed=' + speed + ')');
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    fireEvent(document, new Event('visibilitychange'));
    expect(screen.getByRole('button', { name: 'statistics.historyExplorer.play' })).toBeVisible();
  } finally {
    if (hidden) Object.defineProperty(document, 'hidden', hidden);
    else Reflect.deleteProperty(document, 'hidden');
  }
});
