export interface Theme {
  id: string;
  name: string;
  dot: string; // color shown on the switcher button
  vars: Record<string, string>;
}

export const themes: Theme[] = [
  {
    id: 'dark',
    name: '暗黑',
    dot: '#a78bfa',
    vars: {
      '--wg-bg': 'rgba(15, 14, 23, 0.93)',
      '--wg-border': 'rgba(255,255,255,0.08)',
      '--wg-text': 'rgba(255,255,255,0.90)',
      '--wg-text-dim': 'rgba(255,255,255,0.42)',
      '--wg-text-muted': 'rgba(255,255,255,0.20)',
      '--wg-accent': '#a78bfa',
      '--wg-accent-bg': 'rgba(167,139,250,0.18)',
      '--wg-accent-border': 'rgba(167,139,250,0.40)',
      '--wg-card': 'rgba(255,255,255,0.03)',
      '--wg-card-hover': 'rgba(255,255,255,0.07)',
      '--wg-input': 'rgba(255,255,255,0.07)',
      '--wg-shadow': '0 25px 60px rgba(0,0,0,0.60)',
      '--wg-tag-text': '#818cf8',
      '--wg-tag-bg': 'rgba(129,140,248,0.12)',
      '--wg-done-text': 'rgba(255,255,255,0.25)',
    },
  },
  {
    id: 'frost',
    name: '磨砂',
    dot: '#7c3aed',
    vars: {
      '--wg-bg': 'rgba(246, 246, 252, 0.92)',
      '--wg-border': 'rgba(0,0,0,0.10)',
      '--wg-text': 'rgba(20,18,40,0.90)',
      '--wg-text-dim': 'rgba(20,18,40,0.48)',
      '--wg-text-muted': 'rgba(20,18,40,0.26)',
      '--wg-accent': '#7c3aed',
      '--wg-accent-bg': 'rgba(124,58,237,0.10)',
      '--wg-accent-border': 'rgba(124,58,237,0.35)',
      '--wg-card': 'rgba(0,0,0,0.03)',
      '--wg-card-hover': 'rgba(0,0,0,0.06)',
      '--wg-input': 'rgba(0,0,0,0.05)',
      '--wg-shadow': '0 25px 60px rgba(0,0,0,0.15)',
      '--wg-tag-text': '#7c3aed',
      '--wg-tag-bg': 'rgba(124,58,237,0.08)',
      '--wg-done-text': 'rgba(20,18,40,0.28)',
    },
  },
  {
    id: 'nord',
    name: 'Nord',
    dot: '#88c0d0',
    vars: {
      '--wg-bg': 'rgba(36, 41, 58, 0.96)',
      '--wg-border': 'rgba(136,192,208,0.14)',
      '--wg-text': 'rgba(236,239,244,0.92)',
      '--wg-text-dim': 'rgba(216,222,233,0.48)',
      '--wg-text-muted': 'rgba(216,222,233,0.26)',
      '--wg-accent': '#88c0d0',
      '--wg-accent-bg': 'rgba(136,192,208,0.16)',
      '--wg-accent-border': 'rgba(136,192,208,0.38)',
      '--wg-card': 'rgba(255,255,255,0.04)',
      '--wg-card-hover': 'rgba(255,255,255,0.08)',
      '--wg-input': 'rgba(255,255,255,0.06)',
      '--wg-shadow': '0 25px 60px rgba(0,0,0,0.50)',
      '--wg-tag-text': '#81a1c1',
      '--wg-tag-bg': 'rgba(129,161,193,0.14)',
      '--wg-done-text': 'rgba(236,239,244,0.28)',
    },
  },
  {
    id: 'amber',
    name: '暖橙',
    dot: '#f59e0b',
    vars: {
      '--wg-bg': 'rgba(28, 20, 8, 0.94)',
      '--wg-border': 'rgba(251,191,36,0.14)',
      '--wg-text': 'rgba(255,245,210,0.92)',
      '--wg-text-dim': 'rgba(255,235,170,0.48)',
      '--wg-text-muted': 'rgba(255,235,170,0.26)',
      '--wg-accent': '#f59e0b',
      '--wg-accent-bg': 'rgba(245,158,11,0.16)',
      '--wg-accent-border': 'rgba(245,158,11,0.38)',
      '--wg-card': 'rgba(255,200,80,0.04)',
      '--wg-card-hover': 'rgba(255,200,80,0.09)',
      '--wg-input': 'rgba(255,200,80,0.07)',
      '--wg-shadow': '0 25px 60px rgba(0,0,0,0.60)',
      '--wg-tag-text': '#fbbf24',
      '--wg-tag-bg': 'rgba(251,191,36,0.12)',
      '--wg-done-text': 'rgba(255,245,210,0.28)',
    },
  },
];

export const getTheme = (id: string) => themes.find(t => t.id === id) ?? themes[0];
