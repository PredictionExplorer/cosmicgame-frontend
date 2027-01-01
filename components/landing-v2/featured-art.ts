import { SIGNATURE_PLATES, type SignaturePlateArt } from '@/components/reading/signaturePlates';

/**
 * The two Signatures the landing features, derived from the reading pages'
 * bundled plates (components/reading/signaturePlates.ts), the one record of
 * their verified seed, cycle, imprint time and preview. Bundled previews keep
 * first paint independent of API/media availability; provenance and
 * reproduction instructions live in public/images/landing/README.md.
 * `RoundNum` is the cycle each was imprinted in and `ImprintedAt` its imprint
 * transaction time in Unix seconds.
 */
function featured(plate: SignaturePlateArt & { imprintedAt: number }) {
  return {
    TokenId: plate.tokenId,
    Seed: plate.seed,
    RoundNum: plate.cycle,
    ImprintedAt: plate.imprintedAt,
    imageSrc: plate.src,
  } as const;
}

export const FEATURED_LANDING_ART = [
  featured(SIGNATURE_PLATES[23]),
  featured(SIGNATURE_PLATES[24]),
] as const;

export type FeaturedLandingArt = (typeof FEATURED_LANDING_ART)[number];

/** One work per original recipient. The first plate belongs to the three-time finalizer. */
export const RECIPIENT_SERIES = [
  { ...FEATURED_LANDING_ART[1], largeSrc: '/images/landing/signature-24-1920.webp' },
  {
    TokenId: 57,
    Seed: '7df5e0ba6194375eb61373957010113588235381653eece5e6de9972947b1710',
    RoundNum: 2,
    ImprintedAt: 1_791_195_277,
    imageSrc: '/images/landing/signature-57.webp',
    imageWidth: 1280,
  },
  { ...FEATURED_LANDING_ART[0], largeSrc: '/images/landing/signature-23-1920.webp' },
  {
    ...featured({ ...SIGNATURE_PLATES[2], imprintedAt: 1_781_506_802 }),
    imageWidth: 1600,
  },
  {
    TokenId: 67,
    Seed: '096b3fe491ce5fee66edae6f601047fcc8af8cbdb1d68a4ad04eaacc20557414',
    RoundNum: 2,
    ImprintedAt: 1_791_195_277,
    imageSrc: '/images/landing/signature-67.webp',
    imageWidth: 1280,
  },
] as const;

/** Published plates chosen for the profiles, matched by original allocation below. */
export const PORTRAITS = [50, 73, 95, 52, 67] as const;
