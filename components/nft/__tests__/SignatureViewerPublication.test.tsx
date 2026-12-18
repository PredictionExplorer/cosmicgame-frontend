import type { ArtFrameProps, ArtStatus } from '@/components/ui/art-frame';
import { getSeedPackageUrl, getSpectralSweepUrl } from '@/utils/urls';

import { act, fireEvent, render, screen } from '@/test-utils';

import { SignatureViewer } from '../SignatureViewer';
import { signatureMedia } from '../signatureMedia';

const mockInvalidate = jest.fn();
const mockMirror = jest.fn<string | null, [string]>();
let mockNotify: (status: ArtStatus) => void;
jest.mock('@tanstack/react-query', () => ({
  ...jest.requireActual('@tanstack/react-query'),
  useQueryClient: () => ({ invalidateQueries: mockInvalidate }),
}));
jest.mock('@/components/ui/art-frame', () => ({
  ...jest.requireActual('@/components/ui/art-frame'),
  ArtFrame: (props: ArtFrameProps) => {
    mockNotify = props.onStatusChange!;
    const source = props.sources[0];
    return <div data-testid="still" data-src={typeof source === 'string' ? source : undefined} />;
  },
}));
jest.mock('@/hooks/useInkFilms', () => ({
  useInkFilms: () => ({
    data: { films: [{ variant: 'medium', url: 'https://media.example/medium.mp4' }] },
  }),
}));
jest.mock('@/components/nft/NFTShareMenu', () => ({
  NFTShareMenu: ({ videoUrl, imageUrl }: { videoUrl?: string; imageUrl?: string }) => (
    <div data-testid="share" data-video={videoUrl} data-image={imageUrl} />
  ),
}));
jest.mock('@/utils/urls', () => ({
  ...jest.requireActual('@/utils/urls'),
  mediaFailoverUrl: (url: string) => mockMirror(url),
}));

const seed = 'a'.repeat(64);
const media = signatureMedia(seed)!;
const sweep = getSpectralSweepUrl(seed);
const main = getSeedPackageUrl(seed, 'videos/web/main.mp4');
const show = () =>
  render(
    <SignatureViewer
      seed={'0x' + seed}
      tokenId={0}
      media={media}
      alt="Study"
      subject="Study"
      tokenLabel="#000000"
      unavailableLabel="Unavailable"
      sizes="100vw"
      spectralSweepUrl={sweep}
    />,
  );
const notify = (status: ArtStatus) => act(() => mockNotify(status));
const select = (label: string) =>
  fireEvent.click(screen.getByRole('radio', { name: 'detail.viewer.' + label }));

beforeEach(() => {
  mockMirror.mockReset().mockReturnValue(null);
  mockInvalidate.mockClear();
  jest.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  jest.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
  jest.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
});
afterEach(() => jest.restoreAllMocks());

it('waits through generation and decode, refreshes just this work once, then permits deliberate playback', () => {
  show();
  for (const stage of [
    'loading',
    'pending',
    'queued',
    'rendering',
    'publishing',
    'loading',
  ] as const) {
    notify(stage);
    expect(screen.queryByRole('radio', { name: 'detail.viewer.motion' })).toBeNull();
    expect(screen.queryByRole('radio', { name: 'detail.viewer.spectral' })).toBeNull();
    expect(screen.queryByRole('radio', { name: 'detail.ink.trigger' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'detail.viewer.fullscreen' })).toBeNull();
    expect(screen.getByTestId('share')).not.toHaveAttribute('data-video');
    expect(screen.getByTestId('share')).not.toHaveAttribute('data-image');
  }
  expect(mockInvalidate).not.toHaveBeenCalled();
  notify('loaded');
  notify('loaded');
  expect(mockInvalidate).toHaveBeenCalledTimes(2);
  expect(mockInvalidate).toHaveBeenCalledWith({ queryKey: ['inkFilms', seed], exact: true });
  expect(mockInvalidate).toHaveBeenCalledWith({ queryKey: ['nftMetadata', 0], exact: true });
  expect(screen.getByRole('radio', { name: 'detail.ink.trigger' })).toBeEnabled();
  expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  expect(document.querySelector('video')).toBeNull();
  expect(screen.getByTestId('share')).toHaveAttribute('data-video', main);
  select('motion');
  const video = screen.getByTestId('signature-motion');
  expect(video.getAttribute('src')).toMatch(/^https?:.*\/videos\/web\/main\.mp4\?published=\d+$/);
  expect(video.getAttribute('poster')).toContain(media.webImage + '?published=');
  select('still');
  expect(screen.getByTestId('still').getAttribute('data-src')).toContain(
    media.webImage + '?published=',
  );
  select('spectral');
  expect(screen.getByTestId('spectral-sweep-video').getAttribute('src')).toContain(
    sweep + '?published=',
  );
});

it('keeps normal playback cacheable, tries the canonical and legacy paths on each mirror once and offers retry', () => {
  mockMirror.mockImplementation((url) =>
    url.replace(/^https?:\/\/[^/]+/, 'https://backup.example'),
  );
  show();
  notify('loaded');
  expect(mockInvalidate).not.toHaveBeenCalled();
  expect(mockMirror).not.toHaveBeenCalled();
  select('motion');
  for (const expected of [main, mockMirror(main), media.video, mockMirror(media.video)]) {
    const video = screen.getByTestId('signature-motion');
    expect(video).toHaveAttribute('src', expected);
    fireEvent.error(video);
  }
  expect(document.querySelector('video')).toBeNull();
  notify('loaded');
  expect(screen.getByRole('radio', { name: 'detail.viewer.motion' })).toBeDisabled();
  expect(screen.getByRole('radio', { name: 'detail.viewer.spectral' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'detail.ink.retry' }));
  expect(screen.getByTestId('signature-motion').getAttribute('src')).toContain(
    main + '?published=',
  );
});

it('forgets a premature failure on publication and stays on the still', () => {
  show();
  notify('loaded');
  select('spectral');
  fireEvent.error(screen.getByTestId('spectral-sweep-video'));
  notify('publishing');
  notify('loaded');
  expect(screen.getByRole('radio', { name: 'detail.viewer.spectral' })).toBeEnabled();
  expect(screen.getByRole('radio', { name: 'detail.viewer.still' })).toBeChecked();
  expect(document.querySelector('video')).toBeNull();
  expect(screen.queryByText('detail.viewer.motionError')).toBeNull();
});
