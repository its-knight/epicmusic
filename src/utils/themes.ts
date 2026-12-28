import type { ThemeGroupId, ThemeId } from '../types/music';

export interface ThemeMeta {
  id: ThemeId;
  group: ThemeGroupId;
  swatch: string;
  isLight?: boolean;
}

export const THEME_GROUPS: Array<{ id: ThemeGroupId; themes: ThemeMeta[] }> = [
  {
    id: 'glass',
    themes: [
      {
        id: 'liquid-glass',
        group: 'glass',
        swatch: 'linear-gradient(135deg, #7dd3fc 0%, #a78bfa 100%)',
      },
      {
        id: 'midnight-aurora',
        group: 'glass',
        swatch: 'linear-gradient(135deg, #0b1633 0%, #38bdf8 52%, #818cf8 100%)',
      },
      {
        id: 'frost-white',
        group: 'glass',
        swatch: 'linear-gradient(135deg, #f8fafc 0%, #cbd5e1 55%, #0284c7 100%)',
        isLight: true,
      },
    ],
  },
  {
    id: 'neon',
    themes: [
      {
        id: 'matrix',
        group: 'neon',
        swatch: 'linear-gradient(135deg, #020503 0%, #00ff41 100%)',
      },
      {
        id: 'cyberpunk',
        group: 'neon',
        swatch: 'linear-gradient(135deg, #00f0ff 0%, #ff007f 100%)',
      },
      {
        id: 'synthwave',
        group: 'neon',
        swatch: 'linear-gradient(135deg, #ff7b3b 0%, #ff2e93 100%)',
      },
      {
        id: 'crimson-viper',
        group: 'neon',
        swatch: 'linear-gradient(135deg, #090304 0%, #ff1e3c 100%)',
      },
    ],
  },
  {
    id: 'chill',
    themes: [
      {
        id: 'gold-obsidian',
        group: 'chill',
        swatch: 'linear-gradient(135deg, #171411 0%, #d4af5f 100%)',
      },
      {
        id: 'lofi-matcha',
        group: 'chill',
        swatch: 'linear-gradient(135deg, #1d2d23 0%, #8fbf9a 100%)',
      },
    ],
  },
];

export const ALL_THEME_IDS: ThemeId[] = THEME_GROUPS.flatMap((g) => g.themes.map((t) => t.id));

export function isValidThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && (ALL_THEME_IDS as string[]).includes(value);
}

export function getThemeMeta(id: ThemeId): ThemeMeta {
  for (const group of THEME_GROUPS) {
    const match = group.themes.find((t) => t.id === id);
    if (match) return match;
  }
  return THEME_GROUPS[0].themes[0];
}
