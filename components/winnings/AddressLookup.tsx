'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useRouter } from '@/i18n/navigation';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { isZeroAddress } from '@/utils/format';

import { participantAddress } from './participantAddress';

export function publicAddress(raw?: string) {
  const value = participantAddress(raw);
  return value && !isZeroAddress(value) ? value : null;
}

export function resultsHref(cycle?: number | null, address?: string | null) {
  const params = new URLSearchParams();
  if (cycle != null) params.set('cycle', String(cycle));
  if (address) params.set('address', address);
  return '/my-results' + (params.size ? '?' + params.toString() : '');
}

/** Public lookups from account and cycle pages open the same receipt.
 * Connected wallets only enter a URL after an explicit address lookup. */
export function AddressLookup({
  className,
  cycle,
  invalidParam,
  onClose,
}: {
  className?: string;
  cycle?: number | null;
  invalidParam?: boolean;
  onClose?: () => void;
}) {
  const t = useTranslations('myPages');
  const router = useRouter();
  const [submitting, start] = useTransition();
  const [invalid, setInvalid] = useState(!!invalidParam);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const address = publicAddress(String(new FormData(event.currentTarget).get('address') ?? ''));
    if (!address) {
      setInvalid(true);
      return;
    }
    start(() => {
      router.push(resultsHref(cycle, address));
      onClose?.();
    });
  };
  return (
    <form
      onSubmit={submit}
      className={cn('mt-4 max-w-2xl', className)}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && onClose) {
          e.preventDefault();
          onClose();
        }
      }}
    >
      <FormField
        label={t('allocations.lookup.label')}
        error={invalid ? t('allocations.lookup.invalid') : null}
        hint={t('results.lookupHint')}
      >
        {(control) => (
          <div className="flex flex-wrap gap-2">
            <Input
              {...control}
              name="address"
              autoFocus={!!onClose}
              enterKeyHint="search"
              type="text"
              placeholder="0x…"
              autoCapitalize="off"
              autoComplete="off"
              spellCheck={false}
              autoCorrect="off"
              onChange={() => setInvalid(false)}
              className="min-h-11 min-w-0 flex-1 basis-44 font-mono max-sm:text-base"
            />
            <Button type="submit" loading={submitting} className="min-h-11" variant="outline">
              {t('allocations.lookup.submit')}
              <ArrowRight aria-hidden />
            </Button>
          </div>
        )}
      </FormField>
    </form>
  );
}
