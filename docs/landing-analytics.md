# Measuring the homepage

Open [Web Analytics](https://vercel.com/randomwalknft/cosmic-front-blue/analytics)
for the `cosmic-front-blue` project, choose Production, and open Events. Each name
starting with **CS** is a visit milestone. Use the same date range for comparisons.
Vercel reports estimated visitors separately from event counts.

## Private report

```sh
npm run analytics:landing
npm run analytics:landing -- --days 30
npm run analytics:landing -- --days 7 --locale zh-TW
```

The command reads the [Web Analytics aggregate API](https://vercel.com/docs/analytics/web-analytics-api)
and replaces `output/landing-analytics/index.html` and `counts.json`. These are
private snapshots outside the web root. Refresh by rerunning the command.
The default includes today and the six previous UTC calendar days. The latest
hour can still be incomplete. The command accepts one through 365 days, subject
to the reporting window on the account. A locale filter selects the language
at each event. Use all languages to include paths across language changes.

Authentication uses the signed-in Vercel CLI. If the CLI is missing, npm
runs a pinned CLI in its package cache. For a non-interactive run, the command
also accepts a Vercel access token supplied as `VERCEL_TOKEN` in the local
environment. Never put this token in client code, a public variable, or a report.
An API or authentication error fails the command without replacing the last report.

## The ordered path

| Stage    | Event                        | When it qualifies                                                                                                         |
| -------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Visit    | CS Landing visit             | The public homepage becomes visible with JavaScript running. A visit starting with a guide alone is excluded.             |
| Watched  | CS Film watched              | At least 50% of the 12.5-second film played in distinct intervals with at least half the player visible in a visible tab. |
| Explored | CS Film to NFT               | The visitor deliberately interacts with an NFT after watching.                                                            |
| Opened   | CS Film to NFT to study      | A guide or the white paper opens in the foreground after that interaction.                                                |
| Read     | CS Film to NFT to deep study | At least 60 active seconds in a single article and the viewport center reached its midpoint.                              |

For the overall completion rate, divide the final event count by the first.
For the biggest drop, compare adjacent steps. Only the ordered events establish
sequence. The browser checks the order before sending them. A second deliberate
artwork action can qualify after watching even when a visitor explored earlier.

The reading clock counts time only while the article body overlaps the middle
half of a visible, focused viewport. It stops in background tabs and after
30 seconds without activity. Scrolling, tapping, pressing a key or returning
focus resumes it. Time does not carry over between articles. This is a proxy for
attention. Understanding, intent and the effect of any one design choice cannot
be inferred from a visit.

## Other routes

- **CS Film started** requires advancing playback. For the start and both viewing milestones, `source` indicates whether playback first began automatically or manually. **CS Film 90 percent** indicates near-completion.
  **CS Film skipped** measures the explicit Skip film link, which remains available
  near the end. These events can overlap. Skipping by scrolling is not a click.
- **CS NFT interaction** includes deliberately changing artwork or medium,
  enlarging a work, opening a specific NFT record, revealing an orbital outcome,
  or using the art animation. Automatic rotation, a hover, and prefetches do not count.
  The `source` property describes the first action that qualified.
- **CS How it is made** records use of the primary link to the on-page explanation.
  **CS Study opened** and **CS Deep study** cover guide and white-paper visits
  after the homepage even when the film or art was skipped. **CS NFT to study**
  and **CS NFT to deep study** cover the artwork-first path regardless of playback.
  The reading `source` separates `art-guide`, `guide` and `white-paper`.
- Neither a hub visit nor a PDF download establishes an active read. The
  measurement stays on cosmicsignature.com. Activity in the separate app,
  another tab, another device or an offline reader cannot be joined to it.

## Limits and verification

A tab stores completed flags and the time of the latest measured action in
`cs-landing-v1`. After a 30-minute gap the next measurement ignores stale
progress. The browser discards session storage with the tab. When unavailable,
the current document uses memory only. No visitor ID is generated. The site
sends only fixed event names and categories plus the selected language. Custom
event URLs omit query strings and fragments. DNT and GPC signals suppress these
events. See the [privacy notice](https://app.cosmicsignature.com/privacy).

A milestone fires once per visit, up to 14 distinct events. Vercel's
[visitor estimates](https://vercel.com/docs/analytics/privacy-policy) can count
the same person again across days or devices. Do not sum daily unique visitors.
A reporting boundary, traffic filtering or a blocked request can remove part of
a sequence. Rates are suppressed when a denominator is zero or smaller than the
numerator. Compare several full periods, especially at low traffic.

For verification use a fresh tab at
[the labeled test entry](https://cosmicsignature.com/?cs_check=1).
Watch the film, change the medium, follow **How it’s made**, open the art guide
and actively read past the midpoint for a minute. In Events, filter **QA Landing**
by the `step` property. The last step is `filmArtDeep`. Test milestones do not
enter the CS report. Close the tab after testing. Automated browser checks
inspect the real SDK queue locally without submitting visitor events to Vercel.
