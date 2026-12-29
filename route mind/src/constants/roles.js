/**
 * User Roles & Role-Based Access Control constants
 */

export const USER_ROLES = {
  ADMIN: 'admin',
  DRIVER: 'driver',
  SALESMAN: 'salesman',
  CUSTOMER: 'customer',
};

export const ROLE_LABELS = {
  [USER_ROLES.ADMIN]: 'Administrator',
  [USER_ROLES.DRIVER]: 'Driver / Field Agent',
  [USER_ROLES.SALESMAN]: 'Salesman',
  [USER_ROLES.CUSTOMER]: 'Customer',
};

export const ROLE_COLORS = {
  [USER_ROLES.ADMIN]: {
    badge: 'bg-secondary/10 text-secondary',
    dot: '#4F46E5',
  },
  [USER_ROLES.DRIVER]: {
    badge: 'bg-primary/10 text-primary',
    dot: '#2563EB',
  },
  [USER_ROLES.SALESMAN]: {
    badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
    dot: '#D97706',
  },
  [USER_ROLES.CUSTOMER]: {
    badge: 'bg-success/10 text-success',
    dot: '#22C55E',
  },
};

export const ALL_ROLES = Object.values(USER_ROLES);

