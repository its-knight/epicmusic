import { hashString } from './musicLogic';

export interface ArtworkPalette {
  bgFrom: string;
  bgTo: string;
  accent: string;
  ring: string;
  variant: 0 | 1 | 2 | 3;
}

const PALETTES: Array<Omit<ArtworkPalette, 'variant'>> = [
  { bgFrom: '#1f1916', bgTo: '#3a2417', accent: '#e5933a', ring: 'rgba(229,147,58,0.28)' },
  { bgFrom: '#151b22', bgTo: '#213142', accent: '#6fa4d8', ring: 'rgba(111,164,216,0.26)' },
  { bgFrom: '#181c1a', bgTo: '#22362d', accent: '#5db38c', ring: 'rgba(93,179,140,0.26)' },
  { bgFrom: '#1c181d', bgTo: '#332535', accent: '#c987b8', ring: 'rgba(201,135,184,0.26)' },
  { bgFrom: '#1b1a16', bgTo: '#342f1e', accent: '#d9b55c', ring: 'rgba(217,181,92,0.26)' },
  { bgFrom: '#1a1618', bgTo: '#351f24', accent: '#d87878', ring: 'rgba(216,120,120,0.26)' },
];

export function getArtworkPalette(seed: string): ArtworkPalette {
  const hash = hashString(seed || 'epic-music');
  const palette = PALETTES[hash % PALETTES.length];
  const variant = ((hash >>> 4) % 4) as 0 | 1 | 2 | 3;
  return { ...palette, variant };
}
