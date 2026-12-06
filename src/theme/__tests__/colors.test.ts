import { palette } from '../colors';

// WCAG relative luminance, used to keep body text readable as the palette evolves.
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe('palette', () => {
  it('defines the same color names for both schemes', () => {
    expect(Object.keys(palette.dark).sort()).toEqual(Object.keys(palette.light).sort());
  });

  it.each(['light', 'dark'] as const)('keeps text readable in %s mode (WCAG AA)', (scheme) => {
    const c = palette[scheme];
    expect(contrast(c.text, c.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.textMuted, c.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.primaryText, c.primary)).toBeGreaterThanOrEqual(4.5);
    for (const sev of ['info', 'important', 'urgent'] as const) {
      expect(contrast(c[sev], c.surface)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
