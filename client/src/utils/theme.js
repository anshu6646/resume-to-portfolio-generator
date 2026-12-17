/**
 * Portfolio look: light or dark mode plus one accent colour.
 * Each accent has a main shade (buttons, and text on light pages) and a
 * brighter one (text on dark pages, where the main shade is too dim).
 */
export const ACCENTS = {
  indigo: { label: 'Indigo', main: '#4f46e5', bright: '#818cf8' },
  blue: { label: 'Blue', main: '#2563eb', bright: '#60a5fa' },
  teal: { label: 'Teal', main: '#0d9488', bright: '#2dd4bf' },
  emerald: { label: 'Emerald', main: '#059669', bright: '#34d399' },
  amber: { label: 'Amber', main: '#d97706', bright: '#fbbf24' },
  rose: { label: 'Rose', main: '#e11d48', bright: '#fb7185' },
  violet: { label: 'Violet', main: '#7c3aed', bright: '#a78bfa' },
};

export const DEFAULT_THEME = { mode: 'dark', accent: 'indigo' };

/**
 * Attributes that apply a theme to an element: data-theme selects the light or
 * dark colour tokens (see index.css) and the inline style sets the accent.
 * They end up in the downloaded HTML too, so the file keeps the chosen look.
 */
export function themeProps({ mode, accent }) {
  const a = ACCENTS[accent] ?? ACCENTS[DEFAULT_THEME.accent];
  return {
    'data-theme': mode === 'light' ? 'light' : 'dark',
    style: { '--accent': a.main, '--accent-bright': a.bright },
  };
}

// The choice is remembered in this browser (best effort: storage can be blocked).
const STORAGE_KEY = 'resume-to-portfolio:theme';

export function loadTheme() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && ['light', 'dark'].includes(saved.mode) && ACCENTS[saved.accent]) return saved;
  } catch {
    // ignore: fall back to the default
  }
  return DEFAULT_THEME;
}

export function saveTheme(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(theme));
  } catch {
    // ignore: the theme just won't be remembered
  }
}
