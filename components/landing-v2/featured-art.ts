import type { GravityName } from '@/lib/nftMetadata/gravity';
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

/** The opening film follows this Signature's three paths. */
export const FILM_SIGNATURE = FEATURED_LANDING_ART[0];

export type OrbitRecord = { kind: 'together' | 'escape'; step: number };
type ExhibitWork = FeaturedLandingArt & {
  largeSrc?: string;
  imageWidth?: number;
  photograph: GravityName;
  recordedStep: number;
  outcome: OrbitRecord;
};

/**
 * One work per original recipient, beginning with the recording behind the film.
 * Each photograph is a named angle other than the cover. The simulation outcome
 * comes from properties.simulation.fate in the NFT record. Even an “eternal_dance”
 * has a finite observation horizon. See public/images/landing/README.md.
 */
export const RECIPIENT_SERIES = [
  {
    ...FILM_SIGNATURE,
    largeSrc: '/images/landing/signature-23-1920.webp',
    photograph: 'syzygy',
    recordedStep: 713_360,
    outcome: { kind: 'together', step: 8_000_000 },
  },
  {
    TokenId: 57,
    photograph: 'slingshot',
    recordedStep: 203_183,
    outcome: { kind: 'escape', step: 1_760_000 },
    Seed: '7df5e0ba6194375eb61373957010113588235381653eece5e6de9972947b1710',
    RoundNum: 2,
    ImprintedAt: 1_791_195_277,
    imageSrc: '/images/landing/signature-57.webp',
    imageWidth: 1280,
  },
  {
    ...FEATURED_LANDING_ART[1],
    largeSrc: '/images/landing/signature-24-1920.webp',
    photograph: 'eclipse',
    recordedStep: 797_705,
    outcome: { kind: 'escape', step: 1_530_000 },
  },
  {
    ...featured({ ...SIGNATURE_PLATES[2], imprintedAt: 1_781_506_802 }),
    imageWidth: 1600,
    photograph: 'inscription',
    recordedStep: 805_149,
    outcome: { kind: 'together', step: 8_000_000 },
  },
  {
    TokenId: 67,
    photograph: 'horizon',
    recordedStep: 435_798,
    outcome: { kind: 'escape', step: 1_320_000 },
    Seed: '096b3fe491ce5fee66edae6f601047fcc8af8cbdb1d68a4ad04eaacc20557414',
    RoundNum: 2,
    ImprintedAt: 1_791_195_277,
    imageSrc: '/images/landing/signature-67.webp',
    imageWidth: 1280,
  },
] as const satisfies readonly ExhibitWork[];

export function exhibitWork(work: Pick<ExhibitWork, 'TokenId' | 'Seed'>) {
  return RECIPIENT_SERIES.find(
    (piece) => piece.TokenId === work.TokenId && piece.Seed === work.Seed,
  );
}

/** Published plates chosen for the profiles, matched by original allocation below. */
export const PORTRAITS = [50, 73, 95, 52, 67] as const;
