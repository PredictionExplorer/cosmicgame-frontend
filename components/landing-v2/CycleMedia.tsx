'use client';

import dynamic from 'next/dynamic';

// These two controls now follow the exhibition. Keep their poster, headings
// and links in the server HTML, but split the timers and playback code out
// of the opening artwork's client bundle. A client boundary is required for
// Next to split client components imported by a server-rendered page.
export const IntroFilm = dynamic(() => import('./IntroFilm').then((m) => m.IntroFilm));
export const EventHorizonCountdown = dynamic(() =>
  import('./EventHorizonCountdown').then((m) => m.EventHorizonCountdown),
);
