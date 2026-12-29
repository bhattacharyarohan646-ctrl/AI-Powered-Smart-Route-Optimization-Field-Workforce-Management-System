/**
 * Route & Task Persistence Service.
 *
 * Handles saving AI-optimized routes and dispatching assigned delivery tasks to Firestore.
 * Supports offline / mock storage fallback with instant state sync.
 */
import { setDocument, addToCollection, updateDocument } from '../../firebase/firestore';
import { isFirebaseConfigured, getFirestoreDB } from '../../firebase/config';
import { mockRoutes, mockSalesmanTasks } from '../mockData';

/**
 * Save an AI-optimized route to Firestore.
 * @param {object} routeData
 * @returns {Promise<{success: boolean, route: object, error?: string}>}
 */
export async function saveOptimizedRoute(routeData) {
  const routeId = routeData.routeId || `RT-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`;
  const timestamp = new Date().toISOString();

  const formattedRoute = {
    id: routeId,
    code: routeId,
    name: routeData.name || `Optimized Route ${routeId}`,
    region: routeData.region || 'Delhi NCR / Kolkata Hub',
    status: routeData.driverId ? 'assigned' : 'pending',
    optimized: true,
    optimizationType: routeData.optimizationType || 'AI TSP Balanced',
    stops: routeData.stops?.length || 0,
    completedStops: 0,
    distance: routeData.totalDistance || 0,
    duration: routeData.totalTime || 0,
    startLocation: routeData.startLocation || null,
    returnToDepot: routeData.returnToDepot !== false,
    stopOrder: (routeData.stops || []).map((s, idx) => ({
      stopNumber: idx + 1,
      id: s.id,
      name: s.name || s.customer,
      address: s.address,
      lat: s.lat ?? s.location?.lat,
      lng: s.lng ?? s.location?.lng,
      priority: s.priority || 'normal',
      orderId: s.orderId,
      timeWindow: s.timeWindow,
      phone: s.phone,
      notes: s.notes,
      etaMinutes: s.etaMinutes,
      arrivalTime: s.arrivalTime,
    })),
    driver: routeData.driver
      ? {
          id: routeData.driver.id,
          name: routeData.driver.name,
          phone: routeData.driver.phone,
          vehicle: routeData.driver.vehicle,
          plate: routeData.driver.plate,
        }
      : null,
    driverId: routeData.driverId || routeData.driver?.id || null,
    scheduledDate: routeData.scheduledDate || timestamp.split('T')[0],
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  try {
    // Prepare task payloads for both Firebase and in-memory mock store
    const generatedTasks = (formattedRoute.stopOrder || []).map((stop, i) => ({
      id: `tsk_${routeId}_${i + 1}`,
      routeId,
      driverId: formattedRoute.driverId || 'drv_001',
      stopNumber: stop.stopNumber,
      customer: stop.name || `Customer ${i + 1}`,
      address: stop.address,
      location: { lat: stop.lat, lng: stop.lng },
      lat: stop.lat,
      lng: stop.lng,
      phone: stop.phone || '',
      orderId: stop.orderId || `ORD-${i + 1}`,
      priority: stop.priority || 'normal',
      timeWindow: stop.timeWindow || '',
      notes: stop.notes || '',
      status: i === 0 ? 'in_progress' : 'pending',
      time: stop.arrivalTime || `${10 + Math.floor(i / 2)}:${(i % 2) * 30 || '00'} AM`,
      items: ['Package delivery'],
      amount: 150 + i * 50,
      createdAt: timestamp,
    }));

    try {
      if (isFirebaseConfigured && getFirestoreDB()) {
        await setDocument('routes', routeId, formattedRoute);

        // If a driver is assigned, save individual delivery tasks to Firestore
        if (formattedRoute.driverId) {
          const taskPromises = generatedTasks.map((taskPayload) => {
            return setDocument('tasks', taskPayload.id, taskPayload);
          });
          await Promise.all(taskPromises);
        }
      }
    } catch (firebaseErr) {
      console.warn('Firestore write queued / fallback to local session', firebaseErr);
    }

    // Keep mock data in sync for instant reactivity
    const existingIdx = mockRoutes.findIndex((r) => r.id === routeId);
    if (existingIdx >= 0) {
      mockRoutes[existingIdx] = formattedRoute;
    } else {
      mockRoutes.unshift(formattedRoute);
    }

    // Update mockSalesmanTasks with the driver's active tasks in exact stop sequence
    if (generatedTasks.length > 0) {
      mockSalesmanTasks.length = 0;
      mockSalesmanTasks.push(...generatedTasks);
    }

    return {
      success: true,
      route: formattedRoute,
    };
  } catch (err) {
    console.error('Failed to persist route', err);
    mockRoutes.unshift(formattedRoute);
    return {
      success: true,
      route: formattedRoute,
      warning: 'Saved to local workspace session',
    };
  }
}

/**
 * Assign an existing or new route to a driver.
 * @param {string} routeId
 * @param {object} driver
 * @param {string} scheduledDate
 */
export async function assignRouteToDriver(routeId, driver, scheduledDate) {
  if (!routeId || !driver) throw new Error('Route ID and Driver are required.');

  const updates = {
    driverId: driver.id,
    driver: {
      id: driver.id,
      name: driver.name,
      phone: driver.phone,
      vehicle: driver.vehicle,
      plate: driver.plate,
    },
    status: 'in_progress',
    scheduledDate: scheduledDate || new Date().toISOString().split('T')[0],
    updatedAt: new Date().toISOString(),
  };

  if (isFirebaseConfigured && getFirestoreDB()) {
    await updateDocument('routes', routeId, updates);
  }

  // Update in-memory mock store
  const target = mockRoutes.find((r) => r.id === routeId);
  if (target) {
    Object.assign(target, updates);
  }

  return { success: true, updates };
}

export default { saveOptimizedRoute, assignRouteToDriver };
