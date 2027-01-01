import { render, screen, within, checkA11y } from '@/test-utils';

import { Expressions } from '../Expressions';

it('offers three stills of one Signature with independent deep links and no movie request', async () => {
  const { container } = render(<Expressions />);
  const section = screen.getByRole('region', { name: 'landing.expressions.artTitle' });
  const links = within(section).getAllByRole('link');
  expect(links.map((a) => a.getAttribute('href'))).toEqual([
    'https://app.cosmicsignature.com/detail/47',
    'https://app.cosmicsignature.com/detail/47?ink=image',
    'https://app.cosmicsignature.com/detail/47?gravity=syzygy',
    'https://app.cosmicsignature.com/gallery?edition=gravity',
  ]);
  expect(within(section).getAllByRole('img')).toHaveLength(3);
  expect(section.querySelector('video')).toBeNull();
  expect(links[2]!.querySelector('img')?.getAttribute('srcset')).toContain(
    'gravity_full.webp 3456w',
  );
  await checkA11y(container);
});
