'use client';

import dynamic from 'next/dynamic';

// Keep the opening poster, captions and links in the server HTML. Load the
// film controls only on the landing home and split the live clock separately.
export const IntroFilm = dynamic(() => import('./IntroFilm').then((m) => m.IntroFilm));
export const EventHorizonCountdown = dynamic(() =>
  import('./EventHorizonCountdown').then((m) => m.EventHorizonCountdown),
);
