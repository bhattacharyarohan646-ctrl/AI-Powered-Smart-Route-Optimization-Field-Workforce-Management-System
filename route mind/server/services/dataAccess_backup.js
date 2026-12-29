import { getAdminDb } from './firebaseAdmin.js';
import { createInitialMockState } from '../data/mockStore.js';

let defaultMockState = createInitialMockState();

export function resetMockState(customState) {
  defaultMockState = customState || createInitialMockState();
  return defaultMockState;
}

/**
 * Create a tenant-scoped data repository for either live Firestore or mock/test state.
 */
export function createDataAccess({ mode = process.env.APP_MODE || 'mock', mockState = null } = {}) {
  const isMock = mode.toLowerCase() === 'mock';
  const state = mockState || defaultMockState;

  async function listDeliveries(companyId) {
    if (isMock) {
      return state.deliveries.filter((d) => d.companyId === companyId);
    }
    const db = getAdminDb();
    const snap = await db.collection('deliveries').where('companyId', '==', companyId).limit(200).get();
    return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  }

  async function getDeliveryById(deliveryId) {
    if (isMock) {
      return state.deliveries.find((d) => d.id === deliveryId) || null;
    }
    const db = getAdminDb();
    const snap = await db.collection('deliveries').doc(deliveryId).get();
    return snap.exists ? { id: snap.id, ...snap.data() } : null;
  }

  async function updateDelivery(deliveryId, updates) {
    if (isMock) {
      const idx = state.deliveries.findIndex((d) => d.id === deliveryId);
      if (idx === -1) throw new Error('Delivery not found.');
      state.deliveries[idx] = { ...state.deliveries[idx], ...updates, updatedAt: new Date().toISOString() };
      return state.deliveries[idx];
    }
    const db = getAdminDb();
    const ref = db.collection('deliveries').doc(deliveryId);
    await ref.update({ ...updates, updatedAt: new Date().toISOString() });
    const updated = await ref.get();
    return { id: updated.id, ...updated.data() };
  }

  async function listDrivers(companyId) {
    if (isMock) {
      return state.drivers.filter((d) => d.companyId === companyId);
    }
    const db = getAdminDb();
    const snap = await db.collection('drivers').where('companyId', '==', companyId).limit(100).get();
    return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  }

  async function getDriverById(driverId) {
    if (isMock) {
      return state.drivers.find((d) => d.id === driverId) || null;
    }
    const db = getAdminDb();
    const snap = await db.collection('drivers').doc(driverId).get();
    return snap.exists ? { id: snap.id, ...snap.data() } : null;
  }

  async function listPendingRoleRequests(companyId) {
    if (isMock) {
      return state.pendingRoleRequests.filter((r) => r.companyId === companyId);
    }
    const db = getAdminDb();
    const snap = await db
      .collection('users')
      .where('companyId', '==', companyId)
      .where('requestedRole', 'in', ['driver', 'salesman'])
      .limit(50)
      .get();
    return snap.docs.map((doc) => ({ uid: doc.id, ...doc.data() }));
  }

  function getDepot() {
    return state.depot || { id: 'depot', name: 'Central Hub', lat: 22.5726, lng: 88.3639 };
  }

  async function getDriverLiveLocation(driverId) {
    if (isMock) {
      const driver = state.drivers.find((d) => d.id === driverId);
      return driver ? { ...driver.location, status: driver.status } : null;
    }
    const db = getAdminDb();
    const snap = await db.collection('drivers').doc(driverId).get();
    return snap.exists ? { ...snap.data().location, status: snap.data().status } : null;
  }

  async function getVehicleDetails(vehicleId) {
    if (isMock) {
      return state.vehicles.find((v) => v.id === vehicleId) || null;
    }
    const db = getAdminDb();
    const snap = await db.collection('vehicles').doc(vehicleId).get();
    return snap.exists ? { id: snap.id, ...snap.data() } : null;
  }

  async function getDashboardStatistics(companyId) {
    if (isMock) {
      return {
        totalDeliveries: state.deliveries.filter((d) => d.companyId === companyId).length,
        totalDrivers: state.drivers.filter((d) => d.companyId === companyId).length,
        totalCustomers: state.customers.filter((c) => c.companyId === companyId).length,
        activeDeliveries: state.deliveries.filter((d) => d.companyId === companyId && !['delivered', 'cancelled'].includes(d.status)).length,
        completedDeliveries: state.deliveries.filter((d) => d.companyId === companyId && d.status === 'delivered').length,
        pendingDeliveries: state.deliveries.filter((d) => d.companyId === companyId && d.status === 'pending').length,
        onTimeRate: 94.2,
        routeEfficiency: 86.4,
        activeRoutes: 42,
      };
    }
    const db = getAdminDb();
    const [deliveriesSnap, driversSnap, customersSnap] = await Promise.all([
      db.collection('deliveries').where('companyId', '==', companyId).get(),
      db.collection('drivers').where('companyId', '==', companyId).get(),
      db.collection('customers').where('companyId', '==', companyId).get(),
    ]);
    const deliveries = deliveriesSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    const drivers = driversSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    const customers = customersSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
    const activeDeliveries = deliveries.filter((d) => !['delivered', 'cancelled'].includes(d.status));
    const completedDeliveries = deliveries.filter((d) => d.status === 'delivered');

    return {
      totalDeliveries: deliveries.length,
      totalDrivers: drivers.length,
      totalCustomers: customers.length,
      activeDeliveries: activeDeliveries.length,
      completedDeliveries: completedDeliveries.length,
      pendingDeliveries: deliveries.length - activeDeliveries - completedDeliveries,
      onTimeRate: 94.2,
      routeEfficiency: 86.4,
      activeRoutes: drivers.length,
    };
  }

  return {
    listDeliveries,
    getDeliveryById,
    updateDelivery,
    listDrivers,
    getDriverById,
    listPendingRoleRequests,
    getDriverLiveLocation,
    getVehicleDetails,
    getDashboardStatistics,
    getDailyDeliveryReport: async function(companyId, dateString) {
      if (isMock) {
        const date = dateString ? new Date(dateString) : new Date();
        const startOfDay = new Date(date);
        startOfDay.setUTCHours(0, 0, 0, 0);
        const endOfDay = new Date(startOfDay);
        endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);
        const dayDeliveries = state.deliveries.filter(
          (d) => d.companyId === companyId && new Date(d.date) >= startOfDay && new Date(d.date) < endOfDay
        );
        return {
          date: dateString || new Date().toISOString().slice(0, 10),
          totalDeliveries: dayDeliveries.length,
          delivered: dayDeliveries.filter((d) => d.status === 'delivered').length,
          inTransit: dayDeliveries.filter((d) => d.status === 'in_transit').length,
          pending: dayDeliveries.filter((d) => d.status === 'pending').length,
          cancelled: dayDeliveries.filter((d) => d.status === 'cancelled').length,
        };
      }
      const db = getAdminDb();
      const targetDate = dateString ? new Date(dateString) : new Date();
      const startOfDay = new Date(targetDate);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(startOfDay);
      endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);
      const snap = await db.collection('deliveries')
        .where('companyId', '==', companyId)
        .where('createdAt', '>=', startOfDay.toISOString())
        .where('createdAt', '<', endOfDay.toISOString())
        .get();
      const deliveries = snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
      return {
        date: dateString || new Date().toISOString().slice(0, 10),
        totalDeliveries: deliveries.length,
        delivered: deliveries.filter((d) => d.status === 'delivered').length,
        inTransit: deliveries.filter((d) => d.status === 'in_transit').length,
        pending: deliveries.filter((d) => d.status === 'pending').length,
        cancelled: deliveries.filter((d) => d.status === 'cancelled').length,
      };
    }

    return {
      listDeliveries,
      getDeliveryById,
      updateDelivery,
      listDrivers,
      getDriverById,
      listPendingRoleRequests,
      getDriverLiveLocation,
      getVehicleDetails,
      getDashboardStatistics,
      getDailyDeliveryReport,
      getDepot,
    };
  }
