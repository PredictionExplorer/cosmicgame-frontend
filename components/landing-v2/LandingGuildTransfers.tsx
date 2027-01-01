'use client';

import { useEffect, useState } from 'react';

import { GuildTransferSummary } from '@/components/donations/GuildTransferSummary';
import { summarizeGuildTransfers } from '@/lib/protocolGuild';
import { parseVaultTransfers, VAULT_TRANSFERS_PATH } from '@/services/api/vaultTransfers';

import { LANDING_FETCH_TIMEOUT_MS, landingApiUrl } from './landing-cycle-data';

/** Keep the static landing independent of the API and the app's wallet stack. */
export function LandingGuildTransfers() {
  const [summary, setSummary] = useState<ReturnType<typeof summarizeGuildTransfers>>();

  useEffect(() => {
    let pending: AbortController | undefined;
    async function read() {
      if (document.hidden || pending) return;
      const controller = new AbortController();
      pending = controller;
      const timeout = setTimeout(() => controller.abort(), LANDING_FETCH_TIMEOUT_MS);
      try {
        const response = await fetch(landingApiUrl(VAULT_TRANSFERS_PATH), {
          signal: controller.signal,
        });
        const rows = response.ok ? parseVaultTransfers(await response.json()) : null;
        if (pending) setSummary(summarizeGuildTransfers(rows));
      } catch {
        if (pending) setSummary(null);
      } finally {
        pending = undefined;
        clearTimeout(timeout);
      }
    }
    void read();
    const refresh = window.setInterval(read, 60_000);
    document.addEventListener('visibilitychange', read);
    return () => {
      document.removeEventListener('visibilitychange', read);
      window.clearInterval(refresh);
      pending?.abort();
      pending = undefined;
    };
  }, []);

  return <GuildTransferSummary host="landing" summary={summary} />;
}
