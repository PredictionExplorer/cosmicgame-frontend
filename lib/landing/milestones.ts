/** These are also the public labels in the project's Web Analytics events panel.
 * Keep the reporting command and the browser on a single vocabulary. */
export const MILESTONES = {
  visit: 'CS Landing visit',
  start: 'CS Film started',
  watched: 'CS Film watched',
  almost: 'CS Film 90 percent',
  skip: 'CS Film skipped',
  art: 'CS NFT interaction',
  process: 'CS How it is made',
  open: 'CS Study opened',
  deep: 'CS Deep study',
  artOpen: 'CS NFT to study',
  artDeep: 'CS NFT to deep study',
  filmArt: 'CS Film to NFT',
  filmArtOpen: 'CS Film to NFT to study',
  filmArtDeep: 'CS Film to NFT to deep study',
} as const;

export type Milestone = keyof typeof MILESTONES;
export type Signal =
  | 'visit'
  | 'start'
  | 'watched'
  | 'almost'
  | 'skip'
  | 'art'
  | 'process'
  | 'open'
  | 'deep';
export type Source =
  | 'auto'
  | 'manual'
  | 'ink'
  | 'gravity'
  | 'light'
  | 'work'
  | 'enlarge'
  | 'detail'
  | 'animation'
  | 'seek'
  | 'outcome'
  | 'art-guide'
  | 'guide'
  | 'white-paper';

export const VISIT_STORAGE_KEY = 'cs-landing-v1';
export const VISIT_TTL_MS = 30 * 60_000;

/** A later action can qualify for the ordered path even if that kind of
 * action already happened before the film. Counts never rely on joining
 * separate event totals or sharing a visitor identifier. */
export function advance(seen: Set<Milestone>, signal: Signal): Milestone[] {
  const added: Milestone[] = [];
  function add(key: Milestone) {
    if (seen.has(key)) return;
    seen.add(key);
    added.push(key);
  }
  if (signal === 'open' || signal === 'deep') {
    if (!seen.has('visit')) return added;
    if (signal === 'open') {
      add('open');
      if (seen.has('art')) add('artOpen');
      if (seen.has('filmArt')) add('filmArtOpen');
    } else if (seen.has('open')) {
      add('deep');
      if (seen.has('artOpen')) add('artDeep');
      if (seen.has('filmArtOpen')) add('filmArtDeep');
    }
  } else {
    add('visit');
    add(signal);
    if (signal === 'art' && seen.has('watched')) add('filmArt');
  }
  return added;
}
