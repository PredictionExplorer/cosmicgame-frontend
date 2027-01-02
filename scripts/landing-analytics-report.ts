import type { Milestone } from '../lib/landing/milestones';

import { rate, steps, tableRows, type LandingCounts } from './landing-analytics-core';

const format = (v: number) => v.toLocaleString('en-US');
const escape = (s: string) =>
  s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

export const DASHBOARD = 'https://vercel.com/randomwalknft/cosmic-front-blue/analytics';

/** Standalone, authenticated-at-generation snapshot. No client scripts,
 * external fonts, tracking tags, access credentials or untrusted HTML. */
export function renderReport(counts: LandingCounts, period: string) {
  const total = counts.visit.count;
  const rows = tableRows(counts);
  function table(ordered: boolean) {
    return `<table>
      <thead><tr><th scope="col">${ordered ? 'In sequence' : 'Activity'}</th><th scope="col">Visitors</th><th scope="col">Visits</th><th scope="col">Of visits</th>${ordered ? '<th scope="col">From prior step</th>' : ''}</tr></thead>
      <tbody>${rows
        .filter((r) => steps.some((s) => s === r.key) === ordered)
        .map((r) => {
          const fraction = total && r.count <= total ? r.count / total : 0;
          const index = steps.findIndex((k) => k === r.key);
          const bar =
            ordered && total > 0
              ? `<div class="track" aria-hidden="true"><div style="width:${100 * fraction}%"></div></div>`
              : '';
          return `<tr><th scope="row">${ordered ? `<span>0${index + 1}</span>` : ''}${escape(r.label)}${bar}</th>
        <td data-label="Visitors">${format(r.visitors)}</td><td data-label="Visits">${format(r.count)}</td><td data-label="Of visits">${escape(r.share)}</td>${ordered ? `<td data-label="From prior">${escape(r.conversion)}</td>` : ''}</tr>`;
        })
        .join('')}</tbody></table>`;
  }
  const summary = (key: Milestone, label: string) =>
    `<div><dt>${label}</dt><dd>${format(counts[key].visitors)}</dd></div>`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';base-uri 'none';form-action 'none'">
<title>Cosmic Signature · Landing page report</title>
<style>
  *{box-sizing:border-box}body{background:#0b0b13;color:#f3f1fc;margin:0;font:16px/1.5 system-ui,sans-serif}
  main{width:min(1120px,92%);margin:0 auto;padding:2.5rem 0 4rem}
  header{display:flex;align-items:center;justify-content:space-between;gap:.8rem;flex-wrap:wrap;border-bottom:1px solid #3b384a;padding-bottom:1.5rem}
  header strong{letter-spacing:-.035em;font-size:1.2rem}a{color:#d6c7ff;text-underline-offset:.25em}
  .meta{font-size:.82rem;letter-spacing:.07em;color:#c2bdd5;margin:2.4rem 0 .45rem}
  h1,h2{font-weight:500;letter-spacing:-.04em;line-height:1.1;margin:0}
  h1{font-size:clamp(2.2rem,5.6vw,4.5rem)}h2{font-size:clamp(1.7rem,3.1vw,2.25rem)}
  p{color:#c4bfd5;margin:.8rem 0;max-width:79ch;text-wrap:pretty}
  dl{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));border-block:1px solid #3b384a;gap:1rem;padding-block:1.5rem;margin-block:1.8rem}
  dt{color:#c4bfd5;font-size:.9rem}dd{font-size:clamp(2.1rem,4vw,3.6rem);font-weight:500;line-height:1.2;margin:.2rem 0 0;overflow-wrap:anywhere}
  dl div:last-child dd{color:#cbb9ff}table,dd{font-variant-numeric:tabular-nums}
  section{margin-top:3.1rem}table{border-spacing:0;width:100%;margin:1.1rem 0 1.5rem}
  th,td{padding:.95rem .55rem;border-bottom:1px solid #343242;font-weight:450;text-align:right}
  th:first-child{text-align:left;padding-left:0}th span{font-size:.82rem;margin-right:.8rem;color:#cab8f4}
  thead th{color:#c4bfd5;font-size:.85rem}td:last-child,th:last-child{padding-right:0}
  .track{margin-top:.65rem;height:.33rem;background:#2c293b;overflow:hidden;border-radius:.2rem}
  .track div{height:100%;background:#cbb9ff}
  .lead{font-size:1.15rem;color:#e3d9ff}
  .key{border-left:2px solid #cab8f4;padding-left:1rem}
  footer{margin-top:2rem;border-top:1px solid #3b384a;padding-top:1rem;font-size:.88rem}
  @media(max-width:900px){dl{grid-template-columns:repeat(3,minmax(0,1fr))}}
  @media(max-width:720px){
    dl{grid-template-columns:repeat(2,minmax(0,1fr))}dl div:last-child{grid-column:1/-1}
    table,tbody{display:block}thead{position:absolute;clip-path:inset(50%);width:1px;height:1px;overflow:hidden}
    tr{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding:.95rem 0;border-bottom:1px solid #343242}
    td,th{padding:0;border:0;text-align:left;overflow-wrap:anywhere}th:first-child{grid-column:1/-1;margin-bottom:.7rem}
    td::before{display:block;content:attr(data-label);font-size:.73rem;color:#c4bfd5}
  }
  @media(max-width:390px){tr{grid-template-columns:repeat(2,1fr);row-gap:.45rem}}
  @media print{body{background:white;color:black}p,dt,th,.meta,.lead,a,dl div:last-child dd,thead th{color:inherit}tr{break-inside:avoid}}
</style></head>
<body><main>
<header><strong>Cosmic Signature</strong><a href="${DASHBOARD}" rel="noreferrer">Open Vercel Web Analytics ↗</a></header>
<div class="meta">PRODUCTION · ${escape(period)}</div>
<h1>Landing page engagement</h1>
<p>These are estimates of how many visitors reached each milestone. The full path requires watching the film, exploring an NFT and reading in depth, in that order.</p>
<dl>${summary('visit', 'Homepage')}${summary('watched', 'Watched the film')}${summary('art', 'Explored an NFT')}${summary('deep', 'Read in depth')}${summary('filmArtDeep', 'Completed the path')}</dl>
<p class="lead">${total > 0 ? `${format(counts.filmArtDeep.count)} of ${format(total)} visits completed the path (${escape(rate(counts.filmArtDeep.count, total))}). ${format(counts.deep.count)} visits included deep reading by any route.` : 'No homepage visits recorded in this window yet. Rates will appear when traffic is measured.'}</p>
<section><h2>From film to reading</h2>
<p>Each step requires the steps above it, in order. The last column shows what share of visits continued from the previous step.</p>
${table(true)}</section>
<section><h2>Other ways to explore</h2><p>Visitors can go straight to the art or the reading materials. Each row counts independently unless it specifies an order.</p>${table(false)}</section>
<section class="key"><h2>How to read this</h2>
<p>Film playback must cover distinct seconds while at least half the player is in view. Autoplay and manual starts count. Seeking and repeating a segment cannot fill in unwatched footage.</p>
<p>NFT engagement requires an action such as changing a view, opening the viewer or interacting with the animation. Automatic rotation is excluded.</p>
<p>A deep read requires 60 active seconds on one guide or the white paper and reaching the midpoint of its article. Timing pauses after 30 seconds without activity. This estimates attention and cannot establish understanding.</p>
<p>A visit starts on the homepage in one tab. A 30-minute gap between measured actions starts a new visit. Each milestone counts once per visit. Visitor estimates come from Vercel. They can include repeat visitors across days or devices.</p>
</section>
<footer><p>Private snapshot · QA events are excluded. A dash indicates an unavailable rate. Window boundaries, privacy choices and blocked requests can interrupt a sequence. Activity before tracking began cannot be reconstructed.</p></footer>
</main></body></html>`;
}
