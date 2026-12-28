'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun, Monitor } from 'lucide-react';

type Theme = 'light' | 'dark' | 'system';

export function useTheme() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)');
    function sync() {
      const selected = document.documentElement.dataset.theme;
      setTheme(
        selected === 'light' || selected === 'dark' ? selected : query.matches ? 'dark' : 'light',
      );
    }
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    query.addEventListener('change', sync);
    sync();
    return () => {
      observer.disconnect();
      query.removeEventListener('change', sync);
    };
  }, []);
  return theme;
}

export function ThemeSwitch({ system = false }: { system?: boolean }) {
  const theme = useTheme();
  function apply(value: Theme) {
    document.documentElement.dataset.theme = value;
    try {
      localStorage.setItem('jostrix-theme', value);
    } catch {
      /* Per-page preference in private browsing. */
    }
  }
  const next = theme === 'dark' ? 'light' : 'dark';
  return (
    <div className="flex items-center">
      {system && (
        <button
          type="button"
          className="icon-button"
          onClick={() => apply('system')}
          aria-label="Use system theme"
          title="Use system theme"
        >
          <Monitor size={17} />
        </button>
      )}
      <button
        type="button"
        className="icon-button"
        onClick={() => apply(next)}
        aria-label={`Switch to ${next} mode`}
        title={`Switch to ${next} mode`}
      >
        {next === 'dark' ? <Moon size={18} /> : <Sun size={19} />}
      </button>
    </div>
  );
}
