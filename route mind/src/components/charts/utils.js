/**
 * Shared chart utilities.
 * Dependency-free SVG charts consistent with the RouteMind design system.
 */

export const CHART_COLORS = [
  '#6366f1', // primary (indigo)
  '#a855f7', // secondary (purple)
  '#22c55e', // success (green)
  '#f59e0b', // warning (amber)
  '#ef4444', // danger (red)
  '#0ea5e9', // info (sky)
  '#ec4899', // pink
  '#14b8a6', // teal
];

export const colorFor = (i) => CHART_COLORS[((i % CHART_COLORS.length) + CHART_COLORS.length) % CHART_COLORS.length];

/** Chart color/value mapping used by charts and filter panels. */
export const SERIES_COLORS = {
  primary: '#6366f1',
  secondary: '#a855f7',
  success: '#22c55e',
  warning: '#f59e0b',
  danger: '#ef4444',
  info: '#0ea5e9',
};

/** Format a number for tooltip/axis labels (compact notation). */
export function formatValue(value) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  if (Math.abs(value) >= 1000000) return `${(value / 1000000).toFixed(1)}M`;
  if (Math.abs(value) >= 1000) return `${(value / 1000).toFixed(1)}k`;
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

const HEX_RE = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * Convert a hex color to rgba() with the given alpha.
 * Falls back to plain color when the input is not a valid hex.
 */
export function withAlpha(color, alpha = 1) {
  if (!HEX_RE.test(color)) {
    // e.g. a named color like "currentColor"
    return alpha === 1 ? color : color;
  }
  const hex = color.length === 4
    ? color.replace(/^#/, '#').split('').map((c, i) => (i ? c + c : c)).join('')
    : color;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}