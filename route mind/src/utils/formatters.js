/**
 * Formatting utilities
 */

/**
 * Format a date to a readable string
 * @param {Date|string|number} date
 * @param {object} options
 * @returns {string}
 */
export function formatDate(date, options = {}) {
  if (!date) return '—';
  const d = new Date(date);
  if (isNaN(d)) return '—';
  return d.toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    ...options,
  });
}

/**
 * Format time (HH:MM AM/PM)
 * @param {Date|string|number} date
 * @returns {string}
 */
export function formatTime(date) {
  if (!date) return '—';
  const d = new Date(date);
  if (isNaN(d)) return '—';
  return d.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Format date + time
 */
export function formatDateTime(date) {
  return `${formatDate(date)} · ${formatTime(date)}`;
}

/**
 * Relative time (e.g. "2 hours ago")
 * @param {Date|string|number} date
 * @returns {string}
 */
export function timeAgo(date) {
  if (!date) return '—';
  const seconds = Math.floor((Date.now() - new Date(date)) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(date);
}

/**
 * Format a number as currency
 * @param {number} amount
 * @param {string} currency
 * @returns {string}
 */
export function formatCurrency(amount, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
  }).format(amount || 0);
}

/**
 * Format a number with compact notation (1.2k, 3.4M)
 */
export function formatCompactNumber(num) {
  const val = Number(num) || 0;
  return new Intl.NumberFormat('en-IN', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(val);
}

/**
 * Format a number with commas
 */
export function formatNumber(num) {
  const val = Number(num) || 0;
  return new Intl.NumberFormat('en-IN').format(val);
}

/**
 * Format distance in km or miles
 */
export function formatDistance(km, unit = 'km') {
  const val = Number(km) || 0;
  if (unit === 'mi') return `${(val * 0.621371).toFixed(1)} mi`;
  return `${val.toFixed(1)} km`;
}

/**
 * Format duration in minutes to readable string
 */
export function formatDuration(minutes) {
  const mVal = Number(minutes) || 0;
  if (mVal <= 0) return '0 min';
  if (mVal < 60) return `${Math.round(mVal)} min`;
  const h = Math.floor(mVal / 60);
  const m = Math.round(mVal % 60);
  return m ? `${h}h ${m}m` : `${h}h`;
}

/**
 * Format percentage
 */
export function formatPercent(value, digits = 1) {
  const val = Number(value) || 0;
  return `${val.toFixed(digits)}%`;
}

/**
 * Format phone number
 */
export function formatPhone(phone) {
  if (!phone) return '—';
  const cleaned = ('' + phone).replace(/\D/g, '');
  const indian = cleaned.replace(/^91/, '').match(/^(\d{5})(\d{5})$/);
  if (indian) return `+91 ${indian[1]} ${indian[2]}`;
  return phone;
}

/**
 * Initials from a name
 */
export function getInitials(name = '') {
  return String(name || '')
    .split(' ')
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();
}

/**
 * Get greeting based on time of day
 */
export function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default {
  formatDate,
  formatTime,
  formatDateTime,
  timeAgo,
  formatCurrency,
  formatCompactNumber,
  formatNumber,
  formatDistance,
  formatDuration,
  formatPercent,
  formatPhone,
  getInitials,
  getGreeting,
};
