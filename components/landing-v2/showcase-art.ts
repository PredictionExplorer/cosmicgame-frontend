import {
  bareSeed,
  getAssetsUrl,
  getSeedPackageUrl,
  getThumbUrl,
  getWebImageUrl,
} from '@/utils/urls';
import { ART_WIDTH, type ArtSource } from '@/components/ui/art-frame';

import { exhibitWork, FEATURED_LANDING_ART, FILM_SIGNATURE } from './featured-art';
import type { LandingShowcaseToken } from './useLandingShowcaseTokens';

/*
 * Landing-safe media helpers. components/nft/signatureArt derives the same
 * files, but it imports the @/utils barrel and the traits catalog, which the
 * marketing host's bundle keeps out (utils/__tests__/format-landing-entry).
 */

/** Pixel width of the published `thumb_card.webp`. */
const THUMB_WIDTH = 640;

/** Pixel width of the bundled previews (public/images/landing/README.md). */
const FEATURED_WIDTH = 960;

/** A Signature the landing can show: bundled, or read from the collection. */
export interface ShowcaseArtwork {
  TokenId: number;
  Seed: string;
  RoundNum?: number;
  TokenName?: string;
  Staked?: boolean;
  /** Imprint time in Unix seconds, when known. */
  ImprintedAt?: number;
  /** Bundled previews can paint before the collection responds. */
  imageSrc?: string;
  imageWidth?: number;
  /** Optional 1920px rendition for high-density displays. */
  largeSrc?: string;
}

/** The featured Signatures first, then the collection, newest first, without repeats. */
export function showcaseArtworks(
  tokens: readonly LandingShowcaseToken[],
  series: readonly ShowcaseArtwork[] = FEATURED_LANDING_ART,
): readonly ShowcaseArtwork[] {
  const seen = new Set<number>(series.map((art) => art.TokenId));
  const live: ShowcaseArtwork[] = [];
  for (const token of tokens) {
    if (seen.has(token.TokenId) || token.Seed == null) continue;
    seen.add(token.TokenId);
    live.push({ ...token, Seed: bareSeed(token.Seed) });
  }
  const featured = series.map((art) => {
    const record = tokens.find(
      (token) =>
        token.TokenId === art.TokenId && token.Seed != null && bareSeed(token.Seed) === art.Seed,
    );
    return { ...art, TokenName: record?.TokenName, Staked: record?.Staked };
  });
  return [...featured, ...live];
}

/**
 * The artwork's source chain for ArtFrame / useArtSourceChain: the bundled
 * preview for a featured Signature; otherwise the published thumbnail and
 * full web image as one responsive set, then the full web image and the
 * source PNG on their own. Nothing goes through the image optimizer, so a
 * file preloaded with the same srcset and sizes is the file the plate shows.
 */
export function showcaseSources(artwork: ShowcaseArtwork): readonly ArtSource[] {
  if (artwork.imageSrc) {
    const preview = { src: artwork.imageSrc, width: artwork.imageWidth ?? FEATURED_WIDTH };
    return artwork.largeSrc
      ? [[preview, { src: artwork.largeSrc, width: 1920 }], [preview]]
      : [[preview]];
  }
  const seed = bareSeed(artwork.Seed);
  const webImage = getWebImageUrl(seed);
  return [
    [
      { src: getThumbUrl(seed, 'card'), width: THUMB_WIDTH },
      { src: webImage, width: ART_WIDTH },
    ],
    webImage,
    getAssetsUrl(`cosmicsignature/0x${seed}.png`),
  ];
}

/** The 30-second animation of the simulation, 3456 × 2234 H.264. */
export function showcaseAnimation(artwork: ShowcaseArtwork): string {
  return getAssetsUrl(`cosmicsignature/0x${bareSeed(artwork.Seed)}.mp4`);
}

/** All three views use the selected token's original seed. The first
 * photograph is the alignment from #23, distinct from its eclipse cover. */
export const VIEWS = ['gravity', 'light', 'ink'] as const;
export type ArtworkView = (typeof VIEWS)[number];

export function viewQuery(artwork: ShowcaseArtwork, view: ArtworkView) {
  if (view === 'light') return '';
  if (view === 'ink') return '?ink=image';
  return '?gravity=' + (exhibitWork(artwork)?.photograph ?? 'cover');
}

export function viewSources(artwork: ShowcaseArtwork, view: ArtworkView): readonly ArtSource[] {
  if (view === 'light') return showcaseSources(artwork);
  const fromFilm = artwork.TokenId === FILM_SIGNATURE.TokenId;
  const bundled = exhibitWork(artwork);
  const local = `/images/landing/signature-${artwork.TokenId}-${view}`;
  const stem = view === 'ink' ? 'ember' : gravityStem(artwork);
  const file = (size: string) => getSeedPackageUrl(artwork.Seed, `images/web/${stem}_${size}.webp`);
  const preview = {
    width: view === 'ink' ? 640 : 864,
    src: bundled ? local + '.webp' : file(view === 'ink' ? 'preview' : 'card'),
  };
  const width = view === 'ink' ? ART_WIDTH : 1728;
  const large = {
    width,
    src: fromFilm && bundled ? `${local}-${width}.webp` : file(view === 'ink' ? 'full' : 'preview'),
  };
  return [[preview, large], [preview], [large]];
}

function gravityStem(work: ShowcaseArtwork) {
  const photo = exhibitWork(work)?.photograph;
  return photo ? 'gravity_' + photo : 'gravity';
}

export function zoomSources(work: ShowcaseArtwork, view: ArtworkView): readonly ArtSource[] {
  const sources = viewSources(work, view);
  // Ink already includes the original in its normal responsive set.
  if (view === 'ink') return sources;
  const full =
    view === 'gravity'
      ? getSeedPackageUrl(work.Seed, `images/web/${gravityStem(work)}_full.webp`)
      : getWebImageUrl(work.Seed);
  return [full, ...sources];
}
