import { useColorScheme } from 'react-native';

/**
 * Identidade do app: cartaz de festa de rua brasileiro (lambe-lambe). Tinta azul-marinho, amarelo de papel de
 * cartaz e vermelho de impressão, com títulos numa letra condensada pesada (Anton).
 */
const light = {
  bg: '#F4F5FA',
  surface: '#FFFFFF',
  sunken: '#E7E9F3',
  ink: '#14173D',
  muted: '#5A5F82',
  line: '#D5D8E8',
  brand: '#FFD21F',
  onBrand: '#14173D',
  link: '#2A3BC4',
  love: '#D8203F',
  good: '#0E7A4B',
  goodBg: '#DDF3E7',
  warn: '#8A4B00',
  warnBg: '#FFEBCB',
  bad: '#B3162F',
  badBg: '#FBE1E5',
};

const dark: typeof light = {
  bg: '#0D0F2B',
  surface: '#181B42',
  sunken: '#242856',
  ink: '#F3F4FF',
  muted: '#A9AED6',
  line: '#323770',
  brand: '#FFD21F',
  onBrand: '#14173D',
  link: '#A9B4FF',
  love: '#FF6B82',
  good: '#74DDA6',
  goodBg: '#143F33',
  warn: '#FFC977',
  warnBg: '#47331A',
  bad: '#FF93A3',
  badBg: '#4C1B31',
};

export type Theme = typeof light;

export const palettes = { light, dark };

export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

export const DISPLAY_FONT = 'Anton_400Regular';
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };
export const radius = { sm: 6, md: 10, pill: 999 };

/** Tintas dos cartazes gerados para festas sem imagem; a escolha é estável por festa. */
const POSTERS = [
  { paper: '#FFD21F', ink: '#14173D' },
  { paper: '#2A3BC4', ink: '#FFD21F' },
  { paper: '#D8203F', ink: '#FFF3C4' },
  { paper: '#0E7A4B', ink: '#FFE36B' },
  { paper: '#14173D', ink: '#FF8FA0' },
];

export function posterInk(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return POSTERS[hash % POSTERS.length];
}
