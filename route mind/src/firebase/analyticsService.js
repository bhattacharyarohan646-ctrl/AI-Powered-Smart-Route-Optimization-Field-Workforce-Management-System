/**
 * RouteMind AI — Enterprise Analytics Service Layer.
 *
 * Aggregates Firestore data into dashboard statistics, salesman performance
 * summaries, and delivery analytics. Optimized to minimize reads by using
 * cached aggregates and paginated queries.
 */
import { where } from 'firebase/firestore';
import { COLLECTIONS, QUERY_LIMITS } from '../constants/firebase';
import { firestoreService } from './firestoreService';

const notDeleted = () => where('isDeleted', '==', false);

/**
 * Compute dashboard statistics for the admin role.
 * @returns {Promise<object>} stats snapshot
 */
export async function getAdminStats() {
  const [salesmen, customers, deliveries, routes, tasks] = await Promise.all([
    firestoreService.getMany(COLLECTIONS.SALESMEN, [notDeleted()]),
    firestoreService.getMany(COLLECTIONS.CUSTOMERS, [notDeleted()]),
    firestoreService.getMany(COLLECTIONS.DELIVERIES, [notDeleted()]),
    firestoreService.getMany(COLLECTIONS.ROUTES, [notDeleted()]),
    firestoreService.getMany(COLLECTIONS.TASKS, [notDeleted()]),
  ]);

  const activeSalesmen = salesmen.filter((d) => d.status === 'active').length;
  const pendingDeliveries = deliveries.filter((d) => d.status === 'pending' || d.status === 'assigned').length;
  const completedDeliveries = deliveries.filter((d) => d.status === 'delivered' || d.status === 'completed').length;
  const inTransit = deliveries.filter((d) => d.status === 'in_transit').length;
  const activeRoutes = routes.filter((r) => r.status === 'active' || r.status === 'assigned').length;
  const pendingTasks = tasks.filter((t) => t.status === 'pending').length;

  return {
    totalSalesmen: salesmen.length,
    activeSalesmen,
    totalCustomers: customers.length,
    totalDeliveries: deliveries.length,
    pendingDeliveries,
    completedDeliveries,
    inTransit,
    totalRoutes: routes.length,
    activeRoutes,
    totalTasks: tasks.length,
    pendingTasks,
    completionRate: deliveries.length ? Math.round((completedDeliveries / deliveries.length) * 100) : 0,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Compute salesman performance summary for a specific salesman.
 * @param {string} salesmanId
 * @returns {Promise<object>} performance snapshot
 */
export async function getSalesmanPerformance(salesmanId) {
  const [deliveries, tasks, attendance] = await Promise.all([
    firestoreService.getMany(COLLECTIONS.DELIVERIES, [where('salesmanId', '==', salesmanId), notDeleted()]),
    firestoreService.getMany(COLLECTIONS.TASKS, [where('salesmanId', '==', salesmanId), notDeleted()]),
    firestoreService.getMany(COLLECTIONS.ATTENDANCE, [where('salesmanId', '==', salesmanId), notDeleted()]),
  ]);

  const completed = deliveries.filter((d) => d.status === 'delivered' || d.status === 'completed').length;
  const onTime = deliveries.filter((d) => d.onTime === true).length;
  const totalTasks = tasks.length;
  const completedTasks = tasks.filter((t) => t.status === 'completed').length;
  const presentDays = attendance.filter((a) => a.status === 'present').length;

  return {
    salesmanId,
    totalDeliveries: deliveries.length,
    completedDeliveries: completed,
    pendingDeliveries: deliveries.length - completed,
    onTimeDeliveries: onTime,
    onTimeRate: deliveries.length ? Math.round((onTime / deliveries.length) * 100) : 0,
    totalTasks,
    completedTasks,
    taskCompletionRate: totalTasks ? Math.round((completedTasks / totalTasks) * 100) : 0,
    presentDays,
    attendanceRate: attendance.length ? Math.round((presentDays / attendance.length) * 100) : 0,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Compute fleet-wide analytics (all salesmen).
 * @returns {Promise<object>} fleet snapshot
 */
export async function getFleetAnalytics() {
  const salesmen = await firestoreService.getMany(COLLECTIONS.SALESMEN, [notDeleted()]);

  const performance = await Promise.all(
    salesmen.map((d) => getSalesmanPerformance(d.uid || d.id).catch(() => null))
  );

  const valid = performance.filter(Boolean);
  const avgCompletion = valid.length
    ? Math.round(valid.reduce((sum, p) => sum + p.taskCompletionRate, 0) / valid.length)
    : 0;
  const avgOnTime = valid.length
    ? Math.round(valid.reduce((sum, p) => sum + p.onTimeRate, 0) / valid.length)
    : 0;

  return {
    salesmanCount: salesmen.length,
    avgCompletionRate: avgCompletion,
    avgOnTimeRate: avgOnTime,
    salesmen: valid,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Get delivery analytics (status breakdown).
 * @returns {Promise<object>} delivery snapshot
 */
export async function getDeliveryAnalytics() {
  const deliveries = await firestoreService.getMany(COLLECTIONS.DELIVERIES, [notDeleted()]);

  const byStatus = deliveries.reduce((acc, d) => {
    const status = d.status || 'unknown';
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});

  return {
    total: deliveries.length,
    byStatus,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Subscribe to real-time dashboard statistics.
 * @param {Function} onData
 * @param {Function} [onError]
 * @returns {Function} unsubscribe
 */
export function subscribeAdminStats(onData, onError) {
  return firestoreService.subscribeQuery(
    COLLECTIONS.ANALYTICS,
    [notDeleted(), where('type', '==', 'dashboard')],
    (items) => onData(items[0] || null),
    onError
  );
}

export const analyticsService = {
  getAdminStats,
  getSalesmanPerformance,
  getFleetAnalytics,
  getDeliveryAnalytics,
  subscribeAdminStats,
  QUERY_LIMITS,
};

export default analyticsService;