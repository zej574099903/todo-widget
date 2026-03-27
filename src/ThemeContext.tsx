import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { getTheme, themes } from './themes';
import type { Theme } from './themes';

interface ThemeCtx {
  theme: Theme;
  themeId: string;
  setThemeId: (id: string) => void;
  themes: Theme[];
}

const Ctx = createContext<ThemeCtx>({
  theme: getTheme('dark'),
  themeId: 'dark',
  setThemeId: () => {},
  themes,
});

export const useTheme = () => useContext(Ctx);

function getSystemThemeId() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'frost';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState(() => localStorage.getItem('widget_theme') || 'auto');

  const resolvedId = id === 'auto' ? getSystemThemeId() : id;

  useEffect(() => {
    if (id !== 'auto') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => setId(prev => prev); // force re-render
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [id]);

  const setThemeId = (newId: string) => {
    localStorage.setItem('widget_theme', newId);
    setId(newId);
  };

  return (
    <Ctx.Provider value={{ theme: getTheme(resolvedId), themeId: id, setThemeId, themes }}>
      {children}
    </Ctx.Provider>
  );
}
