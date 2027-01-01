import { fireEvent, render, screen, within } from '@testing-library/react';

import { landingContentEn } from '@/content/landing';

import { archivedReport } from '@/lib/landing/readRecipients';
import { routing } from '@/i18n/routing';
import { APP_ORIGIN, localeHref } from '@/lib/hostRouting';

import { HallOfFame } from '../HallOfFame';

jest.mock('../useLandingShowcaseTokens', () => ({
  useLandingShowcaseTokens: () => ({ tokens: [], status: 'failed' }),
}));

const mockLocale = jest.spyOn(jest.requireMock('next-intl'), 'useLocale');
const props = { hall: landingContentEn.hall, report: archivedReport };
const profiles = () =>
  screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.closest('li')!);

describe('Hall of Fame', () => {
  afterEach(() => {
    mockLocale.mockReturnValue('en');
  });

  it('shows the three largest ETH allocations, each with one of its original works', () => {
    render(<HallOfFame {...props} />);
    expect(profiles()).toHaveLength(3);
    expect(profiles().map((profile) => profile.querySelector('data')?.value)).toEqual([
      '30.93782542112241151',
      '14.529749734165445773',
      '13.982973931727342145',
    ]);
    const leader = profiles()[0]!;
    expect(leader).toHaveTextContent('landing.hall.consecutive(count=3)');
    expect(leader).toHaveTextContent('landing.hall.signature×3');
    expect(leader).toHaveTextContent('landing.hall.finalCst×2');
    expect(profiles()[1]).toHaveTextContent('landing.hall.double(cycle=3)');
    expect(profiles()[2]).toHaveTextContent('landing.hall.collection(count=3,cycle=3)');
    for (const node of profiles()) {
      const wallet = node.querySelector('h3 a')!.getAttribute('href')!.split('/').at(-1);
      const id = Number(
        node.querySelector('a[href*="/detail/"]')!.getAttribute('href')!.split('/').at(-1),
      );
      const recipient = archivedReport.recipients.find((r) => r.address === wallet)!;
      expect(recipient.history.some((c) => c.tokens.includes(id))).toBe(true);
    }
  });

  it('reorders the actual recipients and switches the primary figure, leaving the other two in view', () => {
    render(<HallOfFame {...props} />);
    fireEvent.click(screen.getByRole('radio', { name: 'CST' }));
    expect(profiles().map((node) => node.querySelector('data')?.value)).toEqual([
      '25000',
      '14000',
      '12000',
    ]);
    expect(profiles()[0]).toHaveTextContent('0x7406');
    expect(profiles()[0]).toHaveTextContent('landing.hall.stellar×23');
    expect(profiles()[1]).toHaveTextContent('landing.hall.stellar×14');
    fireEvent.click(screen.getByRole('radio', { name: 'landing.hall.nfts' }));
    expect(profiles().map((node) => node.querySelector('data')?.value)).toEqual(['25', '14', '12']);
    expect(profiles()[0]).toHaveTextContent('25,000 CST');
    expect(profiles()[0]).toHaveTextContent('3.5397 ETH');
  });

  it.each(routing.locales)(
    'links the %s profile, cycles (including zero), and every original token',
    (locale) => {
      mockLocale.mockReturnValue(locale);
      render(<HallOfFame {...props} />);
      const first = profiles()[0]!;
      const address = '0xA169574D0d353E3010997A3E64846b7D1B2a63B6';
      expect(first.querySelector('h3 a')).toHaveAttribute(
        'href',
        localeHref(APP_ORIGIN, '/user/' + address, locale),
      );
      fireEvent.click(within(first).getByText('landing.hall.breakdown'));
      const details = first.querySelector('details')!;
      expect(details.open).toBe(true);
      expect(details.querySelectorAll('a[href*="/allocation/"]')).toHaveLength(4);
      expect(details.querySelectorAll('a[href*="/detail/"]')).toHaveLength(10);
      expect(details.querySelector('a[href*="/allocation/0?"]')).toHaveAttribute(
        'href',
        localeHref(APP_ORIGIN, '/allocation/0', locale) + '?wallet=' + address,
      );
      expect(details.querySelector('a[href$="/detail/0"]')).toHaveAttribute(
        'href',
        localeHref(APP_ORIGIN, '/detail/0', locale),
      );
    },
  );
});
