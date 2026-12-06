/**
 * Palette inspired by marigold garlands and stage lighting: warm neutrals with a
 * saffron primary and a deep magenta secondary. Severity colors are tuned for
 * legibility on both schemes since alerts are read backstage in low light.
 */
export const palette = {
  light: {
    background: '#FBF7F2',
    surface: '#FFFFFF',
    surfaceMuted: '#F3ECE3',
    border: '#E6DCCF',
    text: '#1F1A17',
    textMuted: '#6B6058',
    primary: '#B04812',
    primaryText: '#FFFFFF',
    secondary: '#A3195B',
    info: '#1D6E8C',
    infoBg: '#E3F1F6',
    important: '#9A6200',
    importantBg: '#FDF0D5',
    urgent: '#B42318',
    urgentBg: '#FDE7E4',
    success: '#2E7D4F',
    successBg: '#E3F3E9',
  },
  dark: {
    background: '#14110F',
    surface: '#1E1A17',
    surfaceMuted: '#29231F',
    border: '#3A322C',
    text: '#F5EFE8',
    textMuted: '#B3A79C',
    primary: '#F08A4B',
    primaryText: '#1F1A17',
    secondary: '#E35D9B',
    info: '#6CC3E0',
    infoBg: '#14303A',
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
