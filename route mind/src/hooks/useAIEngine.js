import { useState, useCallback, useMemo } from 'react';
import { aiService, dataService } from '../services';

/**
 * React hook wrapping the RouteMind AI Decision Engine.
 *
 * Provides a stateful, UI-friendly interface to run the full AI decision
 * pipeline over the current live fleet state:
 *   - Driver performance & rankings
 *   - Workforce analytics
 *   - Predictive alerts
 *   - Task scheduling
 *   - Vehicle recommendations
 *   - Insights & notifications
 *   - Report generation
 */
export function useAIEngine() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Run the full decision engine over a live fleet state snapshot.
   * @param {object} state - { drivers, deliveries, routes, attendance, vehicles, optimization, pickupLocation }
   * @param {object} [options]
   * @returns {Promise<object|null>}
   */
  const decide = useCallback(async (state, options) => {
    setLoading(true);
    setError(null);
    try {
      const result = aiService.decide(state, options);
      await new Promise((resolve) => setTimeout(resolve, 250));
      setData(result);
      return result;
    } catch (e) {
      setError(e.message || 'AI decision failed');
      setData(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Convenience: run the engine over the bundled mock fleet state.
   * @returns {Promise<object|null>}
   */
  const decideMock = useCallback(async () => {
    const [drivers, deliveries, routes, attendance, vehicles, performanceData] = await Promise.all([
      Promise.resolve(dataService.fleetState()),
      Promise.resolve(dataService.driverTasks()),
      Promise.resolve(dataService.routes()),
      Promise.resolve(dataService.attendance()),
      Promise.resolve(dataService.vehicles()),
      Promise.resolve(dataService.performanceData()),
    ]);
    const state = {
      drivers,
      deliveries,
      routes,
      attendance,
      vehicles,
      performanceData,
    };
    return decide(state);
  }, [decide]);

  const reset = useCallback(() => {
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  const summary = useMemo(() => {
    if (!data) return null;
    return {
      criticalAlerts: data.alerts?.criticalCount ?? 0,
      highAlerts: data.alerts?.highCount ?? 0,
      totalAlerts: data.alerts?.totalCount ?? 0,
      assignments: data.schedule?.assignedCount ?? 0,
      driverCount: data.workforce?.driverCount ?? 0,
      optimizationScore: data.insights?.metrics?.optimizationScore ?? 0,
      notifications: data.notifications?.length ?? 0,
    };
  }, [data]);

  return {
    data,
    loading,
    error,
    decide,
    decideMock,
    reset,
    summary,
  };
}

export default useAIEngine;
