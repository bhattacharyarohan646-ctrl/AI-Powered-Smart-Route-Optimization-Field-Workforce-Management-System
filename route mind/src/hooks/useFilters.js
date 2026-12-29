import { useState, useCallback } from 'react';

/**
 * Reusable filter state management.
 * - filters: current values keyed by filter name
 * - setFilter(key, value)
 * - resetFilters()
 * - activeCount: number of non-empty filters
 */
export default function useFilters(initial = {}) {
  const [filters, setFilters] = useState(initial);

  const setFilter = useCallback((key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(initial);
  }, [initial]);

  const activeCount = Object.values(filters).filter(
    (v) => v !== '' && v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0)
  ).length;

  return { filters, setFilter, resetFilters, activeCount };
}