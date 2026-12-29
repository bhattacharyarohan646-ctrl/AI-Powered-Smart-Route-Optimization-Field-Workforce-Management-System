import { useState, useCallback } from 'react';
import { optimizeRoute, recalculateRoute, computeNextStopETA } from '../services/optimization';

/**
 * React hook wrapping the RouteMind AI optimization engine.
 *
 * Provides a stateful, UI-friendly interface to run optimizations with
 * loading / error / result state. Reusable across admin, driver, customer.
 */
export function useOptimization() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Run a full route optimization.
   * @param {object} input - { stops, warehouse, drivers, mode, options }
   * @returns {Promise<object|null>}
   */
  const run = useCallback(async (input) => {
    setLoading(true);
    setError(null);
    try {
      // Simulate async boundary so the hook feels like a real API call.
      const result = optimizeRoute(input);
      // Small delay for UX consistency with the rest of the app.
      await new Promise((resolve) => setTimeout(resolve, 300));
      if (!result.success) {
        setError(result.error || 'Optimization failed');
        setData(null);
        return null;
      }
      setData(result);
      return result;
    } catch (e) {
      setError(e.message || 'Optimization failed');
      setData(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Trigger a recalculation based on an event.
   * @param {string} trigger
   * @param {object} input
   */
  const recalculate = useCallback(
    async (trigger, input) => {
      setLoading(true);
      setError(null);
      try {
        const result = recalculateRoute(trigger, input);
        await new Promise((resolve) => setTimeout(resolve, 250));
        if (!result.success) {
          setError(result.error || 'Recalculation failed');
          return null;
        }
        setData(result);
        return result;
      } catch (e) {
        setError(e.message || 'Recalculation failed');
        return null;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  /**
   * Compute a next-stop ETA directly.
   */
  const nextStopETA = useCallback((current, target, options) => {
    return computeNextStopETA(current, target, options);
  }, []);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  return {
    data,
    loading,
    error,
    run,
    recalculate,
    nextStopETA,
    reset,
  };
}

export default useOptimization;
