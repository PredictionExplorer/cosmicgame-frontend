import type { GalleryFilm } from '@/lib/nftMetadata/galleryFilms';
import type { GravityName } from '@/lib/nftMetadata/gravity';

/** The indexer fields the gallery reads from each Cosmic Signature record. */
export interface GalleryNFTData {
  TokenId: number;
  /** A non-cover angle, resolved against the published seed and never read from a URL directly. */
  camera?: GravityName;
  film?: GalleryFilm;
  Seed?: string | number;
  TokenName?: string;
  RoundNum?: number;
  /** Anchored right now (the indexer's field name). */
  Staked?: boolean;
  MintTimeStamp?: number;
  /** Imprint transaction time; the list API ships this rather than `MintTimeStamp`. */
  TimeStamp?: number;
}
