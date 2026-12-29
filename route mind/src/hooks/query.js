import { useQuery } from '@tanstack/react-query';
import { dataService } from '../services';

/**
 * React Query hooks for all data fetching.
 * Each hook returns { data, isLoading, isError, error, refetch }
 */

const QUERY_KEYS = {
  adminStats: ['admin', 'stats'],
  salesmanStats: ['salesman', 'stats'],
  customerStats: ['customer', 'stats'],
  salesmen: ['admin', 'salesmen'],
  customers: ['admin', 'customers'],
  routes: ['admin', 'routes'],
  assignments: ['admin', 'assignments'],
  attendance: ['admin', 'attendance'],
  salesmanTasks: ['salesman', 'tasks'],
  salesmanHistory: ['salesman', 'history'],
  customerOrders: ['customer', 'orders'],
  notifications: (role) => ['notifications', role],
  reports: ['admin', 'reports'],
  aiInsights: ['admin', 'ai-insights'],
  optimizationStops: ['admin', 'optimization-stops'],
  warehouse: ['admin', 'warehouse'],
  optimizationHistory: ['admin', 'optimization-history'],
  optimizationSummary: ['admin', 'optimization-summary'],
  vehicles: ['admin', 'vehicles'],
  performanceData: ['admin', 'performance-data'],
  fleetState: ['admin', 'fleet-state'],
  analyticsData: ['admin', 'analytics'],
  search: (query) => ['search', query],
  reportContext: ['admin', 'report-context'],
};

export const queryKeys = QUERY_KEYS;

export function useAdminStats() {
  return useQuery({
    queryKey: QUERY_KEYS.adminStats,
    queryFn: () => dataService.adminStats(),
  });
}

export function useSalesmanStats() {
  return useQuery({
    queryKey: QUERY_KEYS.salesmanStats,
    queryFn: () => dataService.salesmanStats(),
  });
}

export const useDriverStats = useSalesmanStats;

export function useCustomerStats() {
  return useQuery({
    queryKey: QUERY_KEYS.customerStats,
    queryFn: () => dataService.customerStats(),
  });
}

export function useSalesmen() {
  return useQuery({
    queryKey: QUERY_KEYS.salesmen,
    queryFn: () => dataService.salesmen(),
  });
}

export function useDrivers() {
  return useQuery({
    queryKey: QUERY_KEYS.salesmen,
    queryFn: () => dataService.salesmen(),
  });
}

export function useCustomers() {
  return useQuery({
    queryKey: QUERY_KEYS.customers,
    queryFn: () => dataService.customers(),
  });
}

export function useRoutes() {
  return useQuery({
    queryKey: QUERY_KEYS.routes,
    queryFn: () => dataService.routes(),
  });
}

export function useAssignments() {
  return useQuery({
    queryKey: QUERY_KEYS.assignments,
    queryFn: () => dataService.assignments(),
  });
}

export function useAttendance() {
  return useQuery({
    queryKey: QUERY_KEYS.attendance,
    queryFn: () => dataService.attendance(),
  });
}

export function useSalesmanTasks() {
  return useQuery({
    queryKey: QUERY_KEYS.salesmanTasks,
    queryFn: () => dataService.salesmanTasks(),
  });
}

export const useDriverTasks = useSalesmanTasks;

export function useSalesmanHistory() {
  return useQuery({
    queryKey: QUERY_KEYS.salesmanHistory,
    queryFn: () => dataService.salesmanHistory(),
  });
}

export const useDriverHistory = useSalesmanHistory;

export function useCustomerOrders() {
  return useQuery({
    queryKey: QUERY_KEYS.customerOrders,
    queryFn: () => dataService.customerOrders(),
  });
}

export function useNotificationsQuery(role) {
  return useQuery({
    queryKey: QUERY_KEYS.notifications(role),
    queryFn: () => dataService.notifications(role),
    enabled: !!role,
  });
}

export function useReports() {
  return useQuery({
    queryKey: QUERY_KEYS.reports,
    queryFn: () => dataService.reports(),
  });
}

export function useAIInsights() {
  return useQuery({
    queryKey: QUERY_KEYS.aiInsights,
    queryFn: () => dataService.aiInsights(),
  });
}

export function useOptimizationStops() {
  return useQuery({
    queryKey: QUERY_KEYS.optimizationStops,
    queryFn: () => dataService.optimizationStops(),
  });
}

export function useWarehouse() {
  return useQuery({
    queryKey: QUERY_KEYS.warehouse,
    queryFn: () => dataService.warehouse(),
  });
}

export function useOptimizationHistory() {
  return useQuery({
    queryKey: QUERY_KEYS.optimizationHistory,
    queryFn: () => dataService.optimizationHistory(),
  });
}

export function useOptimizationSummary() {
  return useQuery({
    queryKey: QUERY_KEYS.optimizationSummary,
    queryFn: () => dataService.optimizationSummary(),
  });
}

export function useVehicles() {
  return useQuery({
    queryKey: QUERY_KEYS.vehicles,
    queryFn: () => dataService.vehicles(),
  });
}

export function usePerformanceData() {
  return useQuery({
    queryKey: QUERY_KEYS.performanceData,
    queryFn: () => dataService.performanceData(),
  });
}

export function useFleetState() {
  return useQuery({
    queryKey: QUERY_KEYS.fleetState,
    queryFn: () => dataService.fleetState(),
  });
}

export function useAnalyticsData() {
  return useQuery({
    queryKey: QUERY_KEYS.analyticsData,
    queryFn: () => dataService.analytics(),
  });
}

export function useDeliveries() {
  return useQuery({
    queryKey: ['admin', 'deliveries'],
    queryFn: () => dataService.deliveries(),
  });
}

export function useReportContext() {
  return useQuery({
    queryKey: QUERY_KEYS.reportContext,
    queryFn: () => dataService.reportContext(),
  });
}

export function useGlobalSearch(query) {
  return useQuery({
    queryKey: QUERY_KEYS.search(query || ''),
    queryFn: () => dataService.search(query || ''),
    enabled: !!query && query.trim().length > 0,
  });
}
