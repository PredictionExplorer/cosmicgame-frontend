'use client';

import { createContext, useContext, useState, type ReactNode } from 'react';

import { RECIPIENT_SERIES } from './featured-art';
import type { ShowcaseArtwork } from './showcase-art';

const first = RECIPIENT_SERIES[0];
const SelectedWork = createContext<ShowcaseArtwork>(first);
export const SelectWork = createContext<((next: ShowcaseArtwork) => void) | null>(null);

/** Carry the visitor's choice into the process chapter. Keep the surrounding page server-rendered. */
export function ExhibitSelection({ children }: { children: ReactNode }) {
  const [work, setWork] = useState<ShowcaseArtwork>(first);
  return (
    <SelectWork.Provider value={setWork}>
      <SelectedWork.Provider value={work}>{children}</SelectedWork.Provider>
    </SelectWork.Provider>
  );
}

export function useSelectedWork() {
  return useContext(SelectedWork);
}
