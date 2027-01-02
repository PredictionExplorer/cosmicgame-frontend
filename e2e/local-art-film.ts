import { readFileSync } from 'node:fs';

import type { Route } from '@playwright/test';

// Use an existing local H.264 clip for real decode and seek. Keep the vendor's
// path and byte-range semantics without depending on the live collection.
const clip = readFileSync('public/images/landing/genesis-portrait.mp4');
export async function serveFilm(route: Route) {
  const range = route.request().headers().range;
  const headers = { 'accept-ranges': 'bytes', 'access-control-allow-origin': '*' };
  if (!range) return route.fulfill({ body: clip, contentType: 'video/mp4', headers });
  const match = /^bytes=(\d+)-(\d*)$/.exec(range);
  const start = Number(match?.[1]);
  const end = match?.[2] ? Math.min(Number(match[2]), clip.length - 1) : clip.length - 1;
  if (!match || start > end)
    return route.fulfill({
      status: 416,
      headers: { ...headers, 'content-range': 'bytes */' + clip.length },
    });
  await route.fulfill({
    status: 206,
    contentType: 'video/mp4',
    body: clip.subarray(start, end + 1),
    headers: { ...headers, 'content-range': 'bytes ' + start + '-' + end + '/' + clip.length },
  });
}
