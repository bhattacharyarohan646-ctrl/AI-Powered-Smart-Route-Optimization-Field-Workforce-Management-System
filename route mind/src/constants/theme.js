/**
 * Theme configuration constants
 * Central place for color palette and theme tokens
 */

export const THEME = {
  colors: {
    primary: '#2563EB',
    secondary: '#4F46E5',
    success: '#22C55E',
    danger: '#EF4444',
    warning: '#F59E0B',
    dark: '#0F172A',
    card: '#1E293B',
  },
  gradients: {
    primary: 'linear-gradient(135deg, #2563EB 0%, #4F46E5 100%)',
    hero: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
  },
};

export const THEME_MODES = {
  LIGHT: 'light',
  DARK: 'dark',
};

export const DEFAULT_THEME = THEME_MODES.DARK;
