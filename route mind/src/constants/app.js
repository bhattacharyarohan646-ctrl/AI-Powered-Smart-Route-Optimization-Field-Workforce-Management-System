/**
 * Global application constants
 */

export const APP_CONFIG = {
  NAME: 'RouteMind AI',
  SHORT_NAME: 'RouteMind',
  VERSION: '1.0.0',
  TAGLINE: 'Smart Route Optimization & Field Workforce Management',
  DESCRIPTION:
    'AI-powered platform for route optimization, GPS tracking, and field workforce management.',
};

export const APP_ENV = import.meta.env.VITE_APP_ENV || 'development';
export const APP_MODE = import.meta.env.VITE_APP_MODE || 'mock';
export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const isProduction = APP_ENV === 'production';
export const isMockMode = APP_MODE === 'mock';
