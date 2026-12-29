import * as mockData from './mockData';
import apiClient from './apiClient';
import * as optimizationEngine from './optimization';
import { getOptimizationHistory, getHistorySummary } from './optimization/optimizationHistory';
import * as aiEngine from './ai';
import { isMockMode } from '../constants/app';
import * as firebaseAuth from '../firebase/auth';
import { addToCollection, getDocument, setDocument } from '../firebase/firestore';
import { getFirebaseAuth, isFirebaseConfigured } from '../firebase/config';
import { USER_ROLES } from '../constants/roles';

/**
 * Service layer entry point.
 * In mock mode, returns mock data. When Firebase/API is configured,
 * these functions can be swapped to real implementations.
 */

import { firestoreService } from '../firebase/firestoreService';
import { where, orderBy, limit } from '../firebase/firestore';
import { currentUserId } from '../firebase/schema';

const delay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms));

function getUserRole() {
  try {
    const raw = localStorage.getItem('routemind_auth_session');
    if (!raw) return null;
    return JSON.parse(raw)?.profile?.role || null;
  } catch {
    return null;
  }
}

/**
 * @deprecated Use `useAuth()` from `AuthContext` instead.
 * AuthContext is the single source of truth for authentication and user profiles in RouteMind AI.
 */
export const authService = {
  async login(credentials) {
    if (!isMockMode && isFirebaseConfigured) {
      await firebaseAuth.setSessionPersistence(credentials.remember !== false);
      const firebaseUser = await firebaseAuth.login(credentials);
      const result = await hydrateFirebaseUser(firebaseUser);
      recordAudit('login', firebaseUser.uid);
      return result;
    }
    await delay(600);
    const user = mockData.mockUsers.find(
      (u) =>
        u.email.toLowerCase() === credentials.email.toLowerCase() &&
        u.password === credentials.password
    );
    if (!user) {
      throw new Error('Invalid email or password');
    }
    const { password, ...safeUser } = user;
    return {
      user: safeUser,
      token: `mock_token_${safeUser.id}_${Date.now()}`,
    };
  },

  async register({ name, email, phone, role, password }) {
    if (!isMockMode && isFirebaseConfigured) {
      if (![USER_ROLES.CUSTOMER, USER_ROLES.SALESMAN].includes(role)) {
        throw new Error('Administrator accounts can only be provisioned by an administrator.');
      }
      const firebaseUser = await firebaseAuth.signUp({ name, email, password });
      const profile = { uid: firebaseUser.uid, name, email: firebaseUser.email, phone: phone || '', role, active: true, emailVerified: firebaseUser.emailVerified };
      await setDocument('users', firebaseUser.uid, profile);
      const subColl = role === USER_ROLES.SALESMAN ? 'salesmen' : 'customers';
      await setDocument(subColl, firebaseUser.uid, profile);
      recordAudit('registration', firebaseUser.uid, { role });
      return { user: { id: firebaseUser.uid, ...profile }, token: await firebaseUser.getIdToken() };
    }
    await delay(600);
    const newUser = {
      id: `usr_${Date.now()}`,
      name,
      email,
      phone,
      role,
      active: true,
      createdAt: new Date().toISOString(),
    };
    return { user: newUser, token: `mock_token_${newUser.id}` };
  },

  async logout() {
    if (!isMockMode && isFirebaseConfigured) {
      const uid = getFirebaseAuth()?.currentUser?.uid;
      if (uid) recordAudit('logout', uid);
      return firebaseAuth.logout();
    }
    await delay(200);
  },

  async resetPassword(email) {
    if (!isMockMode && isFirebaseConfigured) return firebaseAuth.resetPassword(email);
    await delay(500);
    return { success: true };
  },

  async loginWithGoogle({ remember = true } = {}) {
    if (isMockMode) throw new Error('Google sign-in requires VITE_APP_MODE=live. Restart the development server after changing .env.');
    if (!isFirebaseConfigured) throw new Error('Firebase is not configured. Add the real Firebase web app values to .env and restart the development server.');
    const firebaseUser = await firebaseAuth.loginWithGoogle(remember);
    const result = await hydrateFirebaseUser(firebaseUser);
    recordAudit('login_google', firebaseUser.uid);
    return result;
  },
};

function recordAudit(action, actorId, details = {}) {
  return addToCollection('activity_logs', { action, actorId, details }).catch(() => undefined);
}

async function hydrateFirebaseUser(firebaseUser) {
  let profile = await getDocument('users', firebaseUser.uid);
  if (!profile) {
    // Google users start as customers; elevated roles are only assigned by trusted admin tooling.
    const baseProfile = { uid: firebaseUser.uid, name: firebaseUser.displayName || '', email: firebaseUser.email || '', phone: firebaseUser.phoneNumber || '', role: USER_ROLES.CUSTOMER, active: true, emailVerified: firebaseUser.emailVerified };
    await setDocument('users', firebaseUser.uid, baseProfile);
    await setDocument('customers', firebaseUser.uid, baseProfile);
    profile = { id: firebaseUser.uid, ...baseProfile };
  }
  if (profile.isDeleted || profile.active === false) throw new Error('This account has been disabled.');
  return { user: { id: firebaseUser.uid, ...profile, emailVerified: firebaseUser.emailVerified }, token: await firebaseUser.getIdToken() };
}

// Generic data services

/**
 * Normalize a string for case-insensitive search matching.
 */
const normalize = (v) => String(v ?? '').toLowerCase().trim();
const matches = (q, ...fields) => q.length > 0 && fields.some((f) => normalize(f).includes(q));

/**
 * Derive a delivery dataset from salesman tasks + customer orders + routes.
 * Used by Global Search, Reports and Analytics so they all consume the same
 * unified source instead of maintaining duplicate copies.
 */
function buildDeliveries() {
  const fromTasks = (mockData.mockSalesmanTasks || []).map((t) => ({
    id: t.id,
    orderId: t.id.replace('stp_', 'ORD-'),
    customer: t.customer,
    driverName: 'James Carter',
    address: t.address,
    status: t.status,
    priority: 'medium',
    eta: t.time,
    amount: t.amount || 0,
  }));
  const fromOrders = (mockData.mockCustomerOrders || []).map((o) => ({
    id: o.id,
    orderId: o.id,
    customer: 'Olivia Bennett',
    driverName: o.driver,
    address: o.address,
    status: o.status,
    priority: 'medium',
    eta: o.eta,
    amount: o.total || 0,
  }));
  return [...fromOrders, ...fromTasks];
}

/** Assemble the context consumed by the AI Report Generator. */
function buildReportContext() {
  return {
    drivers: mockData.mockSalesmen,
    routes: mockData.mockRoutes,
    deliveries: buildDeliveries(),
    attendance: mockData.mockAttendance,
    perf: mockData.mockPerformanceData,
    customers: mockData.mockCustomers,
    vehicles: mockData.mockVehicles,
  };
}

/**
 * Enterprise Global Search — searches drivers, customers, routes,
 * deliveries and reports in one pass and groups results by category.
 */
function searchAll(query) {
  const q = normalize(query);
  const empty = { query, total: 0, drivers: [], customers: [], routes: [], deliveries: [], reports: [] };
  if (!q) return empty;

  const drivers = (mockData.mockSalesmen || [])
    .filter((d) => matches(q, d.name, d.email, d.plate, d.vehicle, d.phone))
    .map((d) => ({ ...d, type: 'driver' }));

  const customers = (mockData.mockCustomers || [])
    .filter((c) => matches(q, c.name, c.email, c.phone, c.address))
    .map((c) => ({ ...c, type: 'customer' }));

  const routes = (mockData.mockRoutes || [])
    .filter((r) => matches(q, r.name, r.code, r.region, r.driver?.name))
    .map((r) => ({ ...r, type: 'route' }));

  const deliveries = buildDeliveries()
    .filter((d) => matches(q, d.orderId, d.customer, d.driverName, d.address, d.status, d.priority))
    .map((d) => ({ ...d, type: 'delivery' }));

  const reports = (mockData.mockReports || [])
    .filter((r) => matches(q, r.title, r.type, r.period))
    .map((r) => ({ ...r, type: 'report' }));

  return {
    query,
    drivers,
    customers,
    routes,
    deliveries,
    reports,
    total: drivers.length + customers.length + routes.length + deliveries.length + reports.length,
  };
}

export const dataService = {
  adminStats: async () => {
    if (isMockMode || !isFirebaseConfigured) return mockData.adminStats;
    try {
      const [drivers, customers, deliveries, routes] = await Promise.all([
        firestoreService.getMany('drivers', [where('isDeleted', '==', false)]).catch(() => []),
        firestoreService.getMany('customers', [where('isDeleted', '==', false)]).catch(() => []),
        firestoreService.getMany('deliveries', [where('isDeleted', '==', false)]).catch(() => []),
        firestoreService.getMany('routes', [where('isDeleted', '==', false)]).catch(() => []),
      ]);
      const deliveredCount = deliveries.filter((d) => d.status === 'delivered').length;
      return {
        ...mockData.adminStats,
        totalDrivers: drivers.length || mockData.adminStats.totalDrivers,
        activeDrivers: drivers.filter((d) => d.status === 'available' || d.status === 'on_trip').length || mockData.adminStats.activeDrivers,
        totalCustomers: customers.length || mockData.adminStats.totalCustomers,
        totalDeliveries: deliveries.length || mockData.adminStats.totalDeliveries,
        deliveriesToday: deliveries.length || mockData.adminStats.deliveriesToday,
        completedDeliveries: deliveredCount || mockData.adminStats.completedDeliveries,
        activeRoutes: routes.length || mockData.adminStats.activeRoutes,
      };
    } catch {
      return mockData.adminStats;
    }
  },

  salesmanStats: async () => {
    if (isMockMode || !isFirebaseConfigured) return mockData.salesmanStats;
    try {
      const uid = currentUserId();
      const tasks = uid
        ? await firestoreService.getMany('tasks', [
            where('isDeleted', '==', false),
            where('driverId', '==', uid),
          ]).catch(() => [])
        : [];
      return {
        ...mockData.salesmanStats,
        tasksToday: tasks.length || mockData.salesmanStats.tasksToday,
        completed: tasks.filter((t) => t.status === 'completed' || t.status === 'delivered').length || mockData.salesmanStats.completed,
      };
    } catch {
      return mockData.salesmanStats;
    }
  },

  customerStats: async () => {
    if (isMockMode || !isFirebaseConfigured) return mockData.customerStats;
    try {
      const uid = currentUserId();
      const orders = uid
        ? await firestoreService.getMany('deliveries', [
            where('isDeleted', '==', false),
            where('customerId', '==', uid),
          ]).catch(() => [])
        : [];
      return {
        ...mockData.customerStats,
        totalOrders: orders.length || mockData.customerStats.totalOrders,
        activeDeliveries: orders.filter((o) => o.status !== 'delivered' && o.status !== 'cancelled').length || mockData.customerStats.activeDeliveries,
        completedOrders: orders.filter((o) => o.status === 'delivered').length || mockData.customerStats.completedOrders,
      };
    } catch {
      return mockData.customerStats;
    }
  },

  salesmen: async () => {
    if (isMockMode || !isFirebaseConfigured) return mockData.mockSalesmen;
    try {
      const uid = currentUserId();
      const role = getUserRole();
      if (role === 'admin') {
        const list = await firestoreService.getMany('salesmen', [where('isDeleted', '==', false)]);
        return list.length ? list : mockData.mockSalesmen;
      }
      if (role === 'salesman' && uid) {
        const single = await firestoreService.getById('salesmen', uid);
        return single ? [single] : [];
      }
      return [];
    } catch {
      return mockData.mockSalesmen;
    }
  },

  drivers: async () => {
    if (isMockMode || !isFirebaseConfigured) return mockData.mockSalesmen;
    try {
      const uid = currentUserId();
      const role = getUserRole();
      if (role === 'admin') {
        const list = await firestoreService.getMany('drivers', [where('isDeleted', '==', false)]);
        return list.length ? list : mockData.mockSalesmen;
      }
      if (role === 'driver' && uid) {
        const single = await firestoreService.getById('drivers', uid);
        return single ? [single] : [];
      }
      return [];
    } catch {
      return mockData.mockSalesmen;
    }
  },

  customers: async () => {
    if (isMockMode || !isFirebaseConfigured) return mockData.mockCustomers;
    try {
      const uid = currentUserId();
      const role = getUserRole();
      if (role === 'admin' || role === 'salesman') {
        const list = await firestoreService.getMany('customers', [where('isDeleted', '==', false)]);
        return list.length ? list : mockData.mockCustomers;
      }
      if (role === 'customer' && uid) {
        const single = await firestoreService.getById('customers', uid);
        return single ? [single] : [];
      }
      return [];
    } catch {
      return mockData.mockCustomers;
    }
  },

  routes: async () => {
    if (isMockMode || !isFirebaseConfigured) return mockData.mockRoutes;
    try {
      const uid = currentUserId();
      const role = getUserRole();
      if (role === 'admin') {
        const list = await firestoreService.getMany('routes', [where('isDeleted', '==', false)]);
        return list.length ? list : mockData.mockRoutes;
      }
      if (role === 'driver' && uid) {
        const list = await firestoreService.getMany('routes', [
          where('driverId', '==', uid),
          where('isDeleted', '==', false),
        ]);
        return list.length ? list : mockData.mockRoutes;
      }
      if (role === 'salesman' && uid) {
        const list = await firestoreService.getMany('routes', [
          where('salesmanId', '==', uid),
          where('isDeleted', '==', false),
        ]);
        return list.length ? list : mockData.mockRoutes;
      }
      return [];
    } catch {
      return mockData.mockRoutes;
    }
  },

  assignments: () => mockData.mockAssignments,

  attendance: async () => {
    if (isMockMode || !isFirebaseConfigured) return mockData.mockAttendance;
    try {
      const uid = currentUserId();
      const role = getUserRole();
      if (role === 'admin') {
        const list = await firestoreService.getMany('attendance', [where('isDeleted', '==', false)]);
        return list.length ? list : mockData.mockAttendance;
      }
      if ((role === 'driver' || role === 'salesman') && uid) {
        const list = await firestoreService.getMany('attendance', [
          where('driverId', '==', uid),
          where('isDeleted', '==', false),
        ]);
        return list.length ? list : mockData.mockAttendance;
      }
      return [];
    } catch {
      return mockData.mockAttendance;
    }
  },

  salesmanTasks: async () => {
    if (isMockMode || !isFirebaseConfigured) return mockData.mockSalesmanTasks;
    try {
      const uid = currentUserId();
      const role = getUserRole();
      if (role === 'admin') {
        const list = await firestoreService.getMany('tasks', [where('isDeleted', '==', false)]);
        return list.length ? list : mockData.mockSalesmanTasks;
      }
      if (role === 'driver' && uid) {
        const list = await firestoreService.getMany('tasks', [
          where('driverId', '==', uid),
          where('isDeleted', '==', false),
        ]);
        return list.length ? list : mockData.mockSalesmanTasks;
      }
      if (role === 'salesman' && uid) {
        const list = await firestoreService.getMany('tasks', [
          where('salesmanId', '==', uid),
          where('isDeleted', '==', false),
        ]);
        return list.length ? list : mockData.mockSalesmanTasks;
      }
      return [];
    } catch {
      return mockData.mockSalesmanTasks;
    }
  },

  driverTasks: function () {
    return this.salesmanTasks();
  },

  salesmanHistory: async () => {
    if (isMockMode || !isFirebaseConfigured) return mockData.mockSalesmanHistory;
    try {
      const uid = currentUserId();
      const role = getUserRole();
      if (role === 'admin') {
        const list = await firestoreService.getMany('route_history', [where('isDeleted', '==', false)]);
        return list.length ? list : mockData.mockSalesmanHistory;
      }
      if (uid) {
        const list = await firestoreService.getMany('route_history', [
          where('driverId', '==', uid),
          where('isDeleted', '==', false),
        ]);
        return list.length ? list : mockData.mockSalesmanHistory;
      }
      return [];
    } catch {
      return mockData.mockSalesmanHistory;
    }
  },

  customerOrders: async () => {
    if (isMockMode || !isFirebaseConfigured) return mockData.mockCustomerOrders;
    try {
      const uid = currentUserId();
      const role = getUserRole();
      if (role === 'admin') {
        const list = await firestoreService.getMany('deliveries', [where('isDeleted', '==', false)]);
        return list.length ? list : mockData.mockCustomerOrders;
      }
      if (role === 'customer' && uid) {
        const list = await firestoreService.getMany('deliveries', [
          where('customerId', '==', uid),
          where('isDeleted', '==', false),
        ]);
        return list.length ? list : mockData.mockCustomerOrders;
      }
      return [];
    } catch {
      return mockData.mockCustomerOrders;
    }
  },

  notifications: async (userRole) => {
    if (isMockMode || !isFirebaseConfigured) {
      return mockData.mockNotifications.filter(
        (n) => !n.userRole || n.userRole === userRole || n.userRole === 'admin'
      );
    }
    try {
      const uid = currentUserId();
      const role = getUserRole() || userRole;
      if (role === 'admin') {
        const list = await firestoreService.getMany('notifications', [where('isDeleted', '==', false)]);
        return list.length ? list : mockData.mockNotifications;
      }
      if (uid) {
        const list = await firestoreService.getMany('notifications', [
          where('recipientId', '==', uid),
          where('isDeleted', '==', false),
        ]);
        return list.length ? list : mockData.mockNotifications.filter((n) => n.recipientId === uid || n.userRole === role);
      }
      return [];
    } catch {
      return mockData.mockNotifications;
    }
  },

  reports: async () => {
    if (isMockMode || !isFirebaseConfigured) return mockData.mockReports;
    try {
      const list = await firestoreService.getMany('reports', [where('isDeleted', '==', false)]);
      return list.length ? list : mockData.mockReports;
    } catch {
      return mockData.mockReports;
    }
  },

  vehicles: async () => {
    if (isMockMode || !isFirebaseConfigured) return mockData.mockVehicles;
    try {
      const list = await firestoreService.getMany('vehicles', [where('isDeleted', '==', false)]);
      return list.length ? list : mockData.mockVehicles;
    } catch {
      return mockData.mockVehicles;
    }
  },

  performanceData: async () => {
    if (isMockMode || !isFirebaseConfigured) return mockData.mockPerformanceData;
    try {
      const uid = currentUserId();
      const role = getUserRole();
      if (role === 'admin') {
        const list = await firestoreService.getMany('driver_performance', [where('isDeleted', '==', false)]);
        return list.length ? list : mockData.mockPerformanceData;
      }
      if (uid) {
        const list = await firestoreService.getMany('driver_performance', [
          where('driverId', '==', uid),
          where('isDeleted', '==', false),
        ]);
        return list.length ? list : mockData.mockPerformanceData;
      }
      return [];
    } catch {
      return mockData.mockPerformanceData;
    }
  },

  deliveries: async () => {
    if (isMockMode || !isFirebaseConfigured) return buildDeliveries();
    try {
      const uid = currentUserId();
      const role = getUserRole();
      let list = [];
      if (role === 'admin') {
        list = await firestoreService.getMany('deliveries', [where('isDeleted', '==', false)]);
      } else if (role === 'driver' && uid) {
        list = await firestoreService.getMany('deliveries', [where('driverId', '==', uid), where('isDeleted', '==', false)]);
      } else if (role === 'salesman' && uid) {
        list = await firestoreService.getMany('deliveries', [where('salesmanId', '==', uid), where('isDeleted', '==', false)]);
      } else if (role === 'customer' && uid) {
        list = await firestoreService.getMany('deliveries', [where('customerId', '==', uid), where('isDeleted', '==', false)]);
      }
      return list.length ? list : buildDeliveries();
    } catch {
      return buildDeliveries();
    }
  },

  aiInsights: () => mockData.mockAIInsights,
  optimizationStops: () => mockData.mockOptimizationStops,
  warehouse: () => mockData.mockWarehouse,
  fleetState: () => mockData.mockFleetState,
  analytics: () => mockData.mockAnalytics,
  reportContext: () => buildReportContext(),
  search: (q) => searchAll(q),
  optimizationHistory: () => getOptimizationHistory(),
  optimizationSummary: () => getHistorySummary(),
};

/**
 * Enterprise AI Decision Engine service facade.
 * Exposes the full AI engine plus the raw mock state seeds consumed by it.
 */
export const aiService = {
  decide: (state, options) => aiEngine.runDecisionEngine(state, options),
  salesmanPerformance: (salesman, options) => aiEngine.computeSalesmanPerformance(salesman, options),
  rankSalesmen: (salesmen, options) => aiEngine.rankSalesmenByPerformance(salesmen, options),
  fleetPerformance: (salesmen, options) => aiEngine.computeFleetPerformanceSummary(salesmen, options),
  workforce: (ctx, options) => aiEngine.computeWorkforceAnalytics(ctx, options),
  alerts: (salesmen, options) => aiEngine.evaluateFleetAlerts(salesmen, options),
  notify: (events) => aiEngine.buildNotifications(events),
  schedule: (input, options) => aiEngine.scheduleDeliveries(input, options),
  recommendVehicle: (vehicles, requirement) => aiEngine.recommendVehicle(vehicles, requirement),
  fleetHealth: (vehicles) => aiEngine.fleetHealthSummary(vehicles),
  generateReport: (input, options) => aiEngine.generateReport(input, options),
  exportReport: (report, format) => aiEngine.exportReport(report, format),
  insights: (ctx, options) => aiEngine.generateInsights(ctx, options),
  engine: aiEngine,
};

// AI Route Optimization service
export const optimizationService = {
  optimize: (input) => optimizationEngine.optimizeRoute(input),
  recalculate: (trigger, input) => optimizationEngine.recalculateRoute(trigger, input),
  nextStopETA: (current, target, options) =>
    optimizationEngine.computeNextStopETA(current, target, options),
  history: () => getOptimizationHistory(),
  historySummary: () => getHistorySummary(),
  solver: optimizationEngine.DEFAULT_SOLVER,
  solvers: Object.keys(optimizationEngine.SOLVERS || {}),
};

export { apiClient };
export { optimizationEngine };
export default { authService, dataService, optimizationService, aiService, apiClient };
