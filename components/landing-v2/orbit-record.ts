import { getMetadataUrl, mediaFailoverUrl } from '@/utils/urls';

import type { OrbitRecord } from './featured-art';
import type { ShowcaseArtwork } from './showcase-art';

function positiveStep(n: unknown): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n > 0;
}

/** Read only the two fields this exhibit explains. Neither URLs nor prose
 * from the media service get passed through to a visitor. */
export function parseOutcome(work: ShowcaseArtwork, data: unknown): OrbitRecord | undefined {
  const p = (
    data as {
      properties?: {
        token_id?: unknown;
        seed?: unknown;
        simulation?: {
          fate?: { outcome?: unknown; horizon_steps?: unknown; ejection_step?: unknown };
        };
      };
    } | null
  )?.properties;
  if (p?.token_id !== work.TokenId || p.seed !== '0x' + work.Seed) return;
  const fate = p.simulation?.fate;
  if (!positiveStep(fate?.horizon_steps)) return;
  if (fate.outcome === 'eternal_dance' && fate.ejection_step == null)
    return { kind: 'together', step: fate.horizon_steps };
  if (
    fate.outcome === 'ejection' &&
    positiveStep(fate.ejection_step) &&
    fate.ejection_step <= fate.horizon_steps
  ) {
    return { kind: 'escape', step: fate.ejection_step };
  }
  return undefined;
}

export async function loadOutcome(work: ShowcaseArtwork, signal: AbortSignal) {
  const url = getMetadataUrl(work.TokenId);
  for (const origin of [url, mediaFailoverUrl(url)]) {
    if (!origin || signal.aborted) break;
    try {
      const res = await fetch(origin, { signal, referrerPolicy: 'no-referrer', redirect: 'error' });
      if (res.ok) {
        const outcome = parseOutcome(work, await res.json());
        if (outcome) return outcome;
      }
    } catch {
      // A second configured media origin may already have the new record.
    }
  }
  return null;
}
