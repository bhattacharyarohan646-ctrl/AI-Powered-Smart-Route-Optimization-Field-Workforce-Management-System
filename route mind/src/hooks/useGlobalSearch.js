import useDebounce from './useDebounce';
import { useGlobalSearch as useGlobalSearchQuery } from './query';

/**
 * Debounced Global Search across drivers, customers, routes,
 * deliveries and reports. Returns the React Query result object.
 */
export default function useGlobalSearch(query, debounceMs = 250) {
  const debounced = useDebounce(query || '', debounceMs);
  return useGlobalSearchQuery(debounced);
}