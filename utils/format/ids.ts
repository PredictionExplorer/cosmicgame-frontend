/**
 * Token and record ids for display. A leaf module with no imports, so the
 * landing bundle can import it on its own (`@/utils/format/ids`) without
 * pulling in the whole formatting layer behind the `@/utils/format` entry,
 * which re-exports it for everyone else.
 */

/** Pads a numeric id with leading zeros for display ("#000123"). */
export const formatId = (id: number | string): string => `#${id.toString().padStart(6, '0')}`;

/** Hex digits kept on each side of the ellipsis. */
const SHORT_SIDE_LENGTH = 4;

/** U+2026, never "...." (the ellipsis is data typography, the same in every locale). */
const ADDRESS_ELLIPSIS = '…';

/**
 * U+2060 WORD JOINER. Line breaking (UAX #14) forbids a break before an
 * ellipsis but allows one after it, so "0x1Ec1…E990" alone can wrap as
 * "0x1Ec1…" over "E990" in a narrow box. The joiner after the ellipsis makes
 * the short form one unbreakable word. It is invisible, has no width, and is
 * ignored by screen readers; copy buttons copy the full address, never this
 * display string.
 */
const ADDRESS_JOIN = `${ADDRESS_ELLIPSIS}\u2060`;

/** Values shortened around the ellipsis: addresses, hashes, anything 0x-prefixed. */
const HEX_PREFIXED = /^0x/i;

/** Short form of an already formatted address, without pulling in a wallet SDK. */
export function shortHex(display: string): string {
  if (!HEX_PREFIXED.test(display) || display.length <= 2 + SHORT_SIDE_LENGTH * 2 + 1)
    return display;
  return `${display.slice(0, 2 + SHORT_SIDE_LENGTH)}${ADDRESS_JOIN}${display.slice(-SHORT_SIDE_LENGTH)}`;
}
