import { useState, useCallback } from 'react';

/**
 * Hook for syncing state with localStorage
 * @param {string} key
 * @param {*} initialValue
 */
export default function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch {
      return initialValue;
    }
  });

  const setValue = useCallback(
    (value) => {
      try {
        const valueToStore =
          value instanceof Function ? value(storedValue) : value;
        setStoredValue(valueToStore);
        window.localStorage.setItem(key, JSON.stringify(valueToStore));
      } catch (error) {
        // eslint-disable-next-line no-console
        console.warn('Error writing to localStorage', error);
      }
    },
    [key, storedValue]
  );

  const removeValue = useCallback(() => {
    try {
      window.localStorage.removeItem(key);
      setStoredValue(initialValue);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn('Error removing from localStorage', error);
    }
  }, [key, initialValue]);

  return [storedValue, setValue, removeValue];
}
