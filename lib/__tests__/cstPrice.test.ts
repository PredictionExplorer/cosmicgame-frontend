import { formatCstUsd } from '@/lib/cstPrice';

describe('formatCstUsd', () => {
  it('preserves meaningful digits below a dollar and below a cent', () => {
    expect(formatCstUsd(0.253298, 'en')).toBe('$0.2533');
    expect(formatCstUsd(0.00000568211, 'en')).toBe('$0.000005682');
    expect(formatCstUsd(0.25, 'en')).toBe('$0.25');
    expect(formatCstUsd(1, 'en')).toBe('$1.00');
  });

  it('follows regional number conventions and rejects invalid values', () => {
    expect(formatCstUsd(1234.5, 'vi')).toBe('1.234,50\u00a0$');
    expect(formatCstUsd(0.25324, 'uk')).toBe('0.2532\u00a0$');
    expect(formatCstUsd(NaN, 'en')).toBe('—');
    expect(formatCstUsd(-0.2, 'en')).toBe('—');
  });
});
