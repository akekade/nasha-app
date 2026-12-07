/**
 * Nasha 2027's Harry Potter theme, kept to color only: scarlet and gold on
 * parchment in light mode, gold on ink in dark mode. Severity colors stay
 * distinct from the scarlet primary so an urgent alert never reads as a button,
 * and are tuned for legibility because alerts are read backstage in low light.
 */
export const palette = {
  light: {
    background: '#F5EFE1',
    surface: '#FFFCF5',
    surfaceMuted: '#EDE4CF',
    border: '#DCCDAC',
    text: '#21170F',
    textMuted: '#66574A',
    primary: '#7F0909',
    primaryText: '#FFF8E7',
    secondary: '#7A5C0A',
    info: '#1F4E79',
    infoBg: '#E2ECF5',
    important: '#8F5B00',
    importantBg: '#FAEDCF',
    urgent: '#B42318',
    urgentBg: '#FCE5E1',
    success: '#1F6B3A',
    successBg: '#E1F0E5',
  },
  dark: {
    background: '#13100E',
    surface: '#1D1916',
    surfaceMuted: '#28221D',
    border: '#3B322A',
    text: '#F3EBDD',
    textMuted: '#B6A894',
    primary: '#D3A625',
    primaryText: '#1A1306',
    secondary: '#F0A8A0',
    info: '#86B8E3',
    infoBg: '#142A3D',
    important: '#F2B84B',
    importantBg: '#3A2C10',
    urgent: '#FF7B6E',
    urgentBg: '#43181399',
    success: '#6FCF97',
    successBg: '#16301F',
  },
} as const;

export type ColorName = keyof typeof palette.light;
export type Colors = Record<ColorName, string>;
