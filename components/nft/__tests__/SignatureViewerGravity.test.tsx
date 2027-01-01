import type { GravitySet } from '@/lib/nftMetadata/gravity';
import { gravityViews } from '@/lib/nftMetadata/gravity';

import { render, screen, fireEvent, checkA11y, within } from '@/test-utils';

import { SignatureViewer } from '../SignatureViewer';
import { signatureMedia } from '../signatureArt';

const mockMedia = jest.fn();
jest.mock('@/hooks/useInkFilms', () => ({
  useInkFilms: (...args: unknown[]) => mockMedia(...args),
}));
jest.mock('@/hooks/usePrefersReducedMotion', () => ({ usePrefersReducedMotion: () => true }));
const base = 'https://media.example/';
const seed = 'a'.repeat(64);
const series: GravitySet = {
  id: 47,
  seed: '0x' + seed,
  cover: 'horizon',
  photos: gravityViews.map((name, i) => ({
    name,
    step: i + 1,
    yaw: 12,
    roll: -2,
    elevation: 7,
    coverage: i === 0 ? [0.19, 0.21] : [],
    full: base + name + '.webp',
    preview: base + name + '-preview.webp',
    card: base + name + '-card.webp',
    print: base + name + '.png',
    wall: base + name + '-wall.png',
  })),
  film: {
    url: base + 'full.mp4',
    master: base + 'master.mp4',
    mobile: base + 'mobile.mp4',
    sameView: true,
    apexFrame: 158,
    durationSeconds: 59,
  },
};
const props = {
  tokenId: 47,
  seed,
  media: signatureMedia(seed),
  subject: 'Test work',
  alt: 'Work',
  tokenLabel: '#47',
  unavailableLabel: 'Missing',
  sizes: '90vw',
};
function data(gravity: GravitySet) {
  mockMedia.mockReturnValue({
    data: { gravity, films: [], poster: undefined, image: { url: base + 'ink.webp' } },
  });
}

beforeAll(() => {
  jest.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  jest.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
});
afterAll(() => jest.restoreAllMocks());

it('opens the measured cover, keeps the film opt-in and switches to the chosen lens', async () => {
  data({ ...series, film: undefined });
  const { container } = render(<SignatureViewer {...props} initialView="cover" />);
  expect(mockMedia).toHaveBeenLastCalledWith(seed, { tokenId: 47, film: false });
  expect(screen.getByTestId('artwork-stage')).toHaveAttribute('data-edition', 'gravity');
  expect(screen.getByRole('radio', { name: 'detail.gravity.title' })).toBeChecked();
  const rail = screen.getByTestId('gravity-rail');
  expect(within(rail).getByText('detail.gravity.pending')).toBeInTheDocument();
  expect(within(rail).getByRole('button', { name: 'detail.gravity.horizon' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  fireEvent.click(within(rail).getByRole('button', { name: 'detail.gravity.syzygy' }));
  expect(within(rail).getByRole('button', { name: 'detail.gravity.syzygy' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect(screen.getByAltText(/Test work.*detail.gravity.syzygy/)).toHaveAttribute(
    'src',
    base + 'syzygy-preview.webp',
  );
  expect(container.querySelector('video')).toBeNull();
  await checkA11y(container);
});
it('releases the movie on a change of view and can seek directly to the calibrated eclipse', () => {
  data(series);
  const { container } = render(<SignatureViewer {...props} initialView="orbit" />);
  expect(container.querySelector('video')).toBeNull();
  fireEvent.click(
    within(screen.getByTestId('gravity-rail')).getByRole('button', { name: /detail.gravity.film/ }),
  );
  const player = screen.getByTestId('gravity-film-video') as HTMLVideoElement;
  expect(mockMedia).toHaveBeenLastCalledWith(seed, { tokenId: 47, film: true });
  expect(player.preload).toBe('none');
  fireEvent.click(screen.getByRole('button', { name: 'detail.gravity.freeze' }));
  expect(player.preload).toBe('metadata');
  expect(player.currentTime).toBe(0);
  fireEvent.loadedMetadata(player);
  expect(Math.floor(60 * player.currentTime)).toBe(158);
  player.currentTime = 5;
  fireEvent.loadedMetadata(player);
  expect(player.currentTime).toBe(5);
  fireEvent.click(screen.getByRole('radio', { name: 'detail.gravity.light' }));
  expect(player.getAttribute('src')).toBeNull();
  expect(screen.getByTestId('artwork-stage')).toHaveAttribute('data-edition', 'original');
});
it('keeps a requested eclipse through a failed source, without seeking the next work', () => {
  data(series);
  const { container } = render(<SignatureViewer {...props} initialView="film" />);
  const first = screen.getByTestId('gravity-film-video') as HTMLVideoElement;
  fireEvent.click(screen.getByRole('button', { name: 'detail.gravity.freeze' }));
  expect(first.currentTime).toBe(0);
  expect(first.preload).toBe('metadata');
  fireEvent.error(first);
  const smaller = screen.getByTestId('gravity-film-video') as HTMLVideoElement;
  expect(smaller).not.toBe(first);
  expect(smaller).toHaveAttribute('src', base + 'mobile.mp4');
  expect(smaller.preload).toBe('metadata');
  fireEvent.loadedMetadata(smaller);
  expect(smaller.currentTime).toBeCloseTo(158.5 / 60);
  fireEvent.click(screen.getByRole('button', { name: 'detail.gravity.orbit' }));
  expect(container.querySelector('video')).toBeNull();
  fireEvent.click(
    within(screen.getByTestId('gravity-rail')).getByRole('button', { name: /detail.gravity.film/ }),
  );
  const reopened = screen.getByTestId('gravity-film-video') as HTMLVideoElement;
  fireEvent.loadedMetadata(reopened);
  expect(reopened.currentTime).toBe(0);
});

it('can pause an already loaded film at the eclipse immediately', () => {
  data(series);
  render(<SignatureViewer {...props} initialView="film" />);
  const video = screen.getByTestId('gravity-film-video') as HTMLVideoElement;
  Object.defineProperty(video, 'readyState', { value: 3 });
  video.currentTime = 16;
  fireEvent.click(screen.getByRole('button', { name: 'detail.gravity.freeze' }));
  expect(video.currentTime).toBeCloseTo(158.5 / 60);
});

it('does not cross over to another work when a cached identity is wrong', () => {
  data({ ...series, id: 4 });
  const { container } = render(<SignatureViewer {...props} initialView="cover" />);
  expect(screen.getByText('detail.gravity.missing')).toBeInTheDocument();
  expect(container.querySelector('video,img')).toBeNull();
});
