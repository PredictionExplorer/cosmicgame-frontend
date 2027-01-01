import { normalizeLocale } from '@/i18n/locale';
import { getPathname } from '@/i18n/navigation';
import { isGravityView, type GravityView } from '@/lib/nftMetadata/gravity';

/** Stable names used in artwork links, independent of the media server's filenames. */
export type InkView = 'image' | 'short' | 'medium' | 'slow';

export type EditionView = InkView | GravityView;
export const INK_VIEW_PARAM = 'ink';
export const GRAVITY_VIEW_PARAM = 'gravity';
export function viewParameter(view: EditionView) {
  return isGravityView(view) ? GRAVITY_VIEW_PARAM : INK_VIEW_PARAM;
}

/** Unknown values never select or load an asset. Links use exact, lowercase names. */
export function parseInkView(value: string | null): InkView | null {
  return value === 'image' || value === 'short' || value === 'medium' || value === 'slow'
    ? value
    : null;
}

/** A shareable artwork link excludes the current page's filters, tracking and fragment. */
export function editionViewHref(tokenId: number, locale: string, view: EditionView): string {
  return `${getPathname({ locale: normalizeLocale(locale), href: `/detail/${tokenId}` })}?${viewParameter(view)}=${view}`;
}

/** Existing ink links stay stable. */
export function inkViewHref(tokenId: number, locale: string, view: InkView) {
  return editionViewHref(tokenId, locale, view);
}
