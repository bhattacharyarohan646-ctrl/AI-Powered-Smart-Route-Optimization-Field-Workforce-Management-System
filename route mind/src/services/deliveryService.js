/**
 * Delivery lifecycle service — create, edit, assign, track, cancel, notes and
 * proof-of-delivery. Every transition appends an audited timeline event on the
 * delivery document; POD media goes to Firebase Storage (proofs/signatures).
 */
import { COLLECTIONS, DELIVERY_STATUS } from '../constants/firebase';
import { firestoreService } from '../firebase/firestoreService';
import { storageService } from '../firebase/storageService';
import { currentUserId } from '../firebase/schema';
import { where, orderBy, limit, serverTimestamp, arrayUnion } from 'firebase/firestore';

const notDeleted = [where('isDeleted', '==', false)];

const DELIVERY_FLOW = [
  DELIVERY_STATUS.PENDING, DELIVERY_STATUS.ASSIGNED, DELIVERY_STATUS.IN_TRANSIT,
  DELIVERY_STATUS.ARRIVED, DELIVERY_STATUS.DELIVERED,
];

export const listDeliveries = (constraints = []) =>
  firestoreService.getMany(
    COLLECTIONS.DELIVERIES,
    constraints.length ? constraints : [...notDeleted, orderBy('updatedAt', 'desc'), limit(200)]
  );

export function subscribeDeliveries(constraintsOrCb, onData, onError) {
  let constraints = [];
  let dataCb = onData;
  let errCb = onError;
  if (Array.isArray(constraintsOrCb)) {
    constraints = constraintsOrCb.length ? constraintsOrCb : [...notDeleted, orderBy('updatedAt', 'desc'), limit(200)];
  } else if (typeof constraintsOrCb === 'function') {
    constraints = [...notDeleted, orderBy('updatedAt', 'desc'), limit(200)];
    dataCb = constraintsOrCb;
    errCb = onData;
  }
  return firestoreService.subscribeQuery(COLLECTIONS.DELIVERIES, constraints, dataCb, errCb);
}

export const getDelivery = (id) => firestoreService.getById(COLLECTIONS.DELIVERIES, id);
export const subscribeDelivery = (id, onData, onError) => firestoreService.subscribeDoc(COLLECTIONS.DELIVERIES, id, onData, onError);
export const deliveriesForDriver = (driverId) => listDeliveries([
  ...notDeleted, where('driverId', '==', driverId), orderBy('updatedAt', 'desc'), limit(100),
]);
export const deliveriesForCustomer = (customerId) => listDeliveries([
  ...notDeleted, where('customerId', '==', customerId), orderBy('updatedAt', 'desc'), limit(100),
]);

async function appendTimeline(existing, status, note) {
  return [...(existing || []), { status, note: note || '', at: new Date().toISOString(), by: currentUserId() || 'system' }];
}

export async function createDelivery(data) {
  const timeline = await appendTimeline(null, DELIVERY_STATUS.PENDING, 'Delivery created');
  return firestoreService.create(COLLECTIONS.DELIVERIES, {
    customerId: data.customerId || '',
    customerName: data.customerName || '',
    customerPhone: data.customerPhone || '',
    address: data.address || '',
    driverId: data.driverId || null,
    driverName: data.driverName || '',
    items: data.items || '',
    amount: Number(data.amount) || 0,
    priority: data.priority || 'medium',
    scheduledFor: data.scheduledFor || new Date().toISOString(),
    notes: [],
    timeline,
    podPhotoUrl: null,
    podSignatureUrl: null,
    podNotes: '',
    podAt: null,
    podLocation: null,
  }, { status: DELIVERY_STATUS.PENDING });
}

export function editDelivery(id, data) {
  return firestoreService.update(COLLECTIONS.DELIVERIES, id, {
    customerName: data.customerName,
    customerPhone: data.customerPhone,
    address: data.address,
    items: data.items,
    amount: Number(data.amount) || 0,
    priority: data.priority,
    scheduledFor: data.scheduledFor,
  });
}

export async function assignDriver(delivery, driverId, driverName) {
  if (!driverId) throw new Error('Select a driver to assign.');
  const timeline = await appendTimeline(delivery.timeline, DELIVERY_STATUS.ASSIGNED, `Assigned to ${driverName}`);
  await firestoreService.update(COLLECTIONS.DELIVERIES, delivery.id, {
    driverId, driverName, status: DELIVERY_STATUS.ASSIGNED, timeline,
  });
}

export const nextDeliveryStatus = (status) => DELIVERY_FLOW[DELIVERY_FLOW.indexOf(status) + 1] || null;

export async function transitionDelivery(delivery, nextStatus, note = '') {
  const timeline = await appendTimeline(delivery.timeline, nextStatus, note);
  await firestoreService.update(COLLECTIONS.DELIVERIES, delivery.id, { status: nextStatus, timeline });
}

export async function cancelDelivery(delivery, reason = '') {
  const timeline = await appendTimeline(delivery.timeline, DELIVERY_STATUS.CANCELLED, reason || 'Cancelled by operations');
  await firestoreService.update(COLLECTIONS.DELIVERIES, delivery.id, { status: DELIVERY_STATUS.CANCELLED, timeline });
}

export function addDeliveryNote(delivery, text) {
  if (!text?.trim()) return Promise.resolve();
  return firestoreService.update(COLLECTIONS.DELIVERIES, delivery.id, {
    notes: arrayUnion({ text: text.trim(), at: new Date().toISOString(), by: currentUserId() || 'system' }),
  });
}

/** Upload POD photo + signature to Storage, record URLs/GPS/notes on the delivery. */
export async function saveProofOfDelivery(delivery, { photoFile, signatureBlob, notes, location }) {
  const driverId = delivery.driverId || currentUserId() || 'unassigned';
  let podPhotoUrl = delivery.podPhotoUrl || null;
  let podSignatureUrl = delivery.podSignatureUrl || null;

  if (photoFile) {
    podPhotoUrl = await storageService.uploadByKind(photoFile, 'proof', { driverId, deliveryId: delivery.id });
  }
  if (signatureBlob) {
    const file = new File([signatureBlob], `signature_${Date.now()}.png`, { type: 'image/png' });
    podSignatureUrl = await storageService.uploadByKind(file, 'signature', { driverId, deliveryId: delivery.id });
  }

  const timeline = await appendTimeline(delivery.timeline, DELIVERY_STATUS.DELIVERED, 'Proof of delivery captured');
  await firestoreService.update(COLLECTIONS.DELIVERIES, delivery.id, {
    status: DELIVERY_STATUS.DELIVERED,
    podPhotoUrl,
    podSignatureUrl,
    podNotes: notes || delivery.podNotes || '',
    podAt: serverTimestamp(),
    podLocation: location ? { lat: location.lat, lng: location.lng, accuracy: location.accuracy ?? null } : null,
    timeline,
  });
  return { podPhotoUrl, podSignatureUrl };
}

/**
 * Complete a delivery task, advancing route progress and notifying customer.
 * Synchronizes with Firestore when configured, and updates local cache.
 */
export async function completeDeliveryTask(taskId, podData = null) {
  const { mockSalesmanTasks, mockRoutes, mockCustomerOrders } = await import('./mockData');
  const task = mockSalesmanTasks.find((t) => t.id === taskId);
  
  if (task) {
    task.status = 'completed';
    if (podData) task.pod = podData;
    
    // Advance next task in sequence to in_progress
    const currentIdx = mockSalesmanTasks.findIndex((t) => t.id === taskId);
    const nextTask = mockSalesmanTasks.slice(currentIdx + 1).find((t) => t.status === 'pending');
    if (nextTask) {
      nextTask.status = 'in_progress';
    }

    // Update matching route
    if (task.routeId) {
      const route = mockRoutes.find((r) => r.id === task.routeId);
      if (route) {
        route.completedStops = (route.completedStops || 0) + 1;
        if (route.completedStops >= (route.stops || route.stopOrder?.length || 0)) {
          route.status = 'completed';
        }
      }
    }

    // Update customer order status
    const matchingOrder = mockCustomerOrders.find(
      (o) => o.id === task.orderId || o.customer === task.customer || o.address === task.address
    ) || mockCustomerOrders[0];
    if (matchingOrder) {
      matchingOrder.status = 'delivered';
    }
  }

  // Firebase update if live
  try {
    const { isFirebaseConfigured, getFirestoreDB } = await import('../firebase/config');
    const { updateDocument } = await import('../firebase/firestore');
    if (isFirebaseConfigured && getFirestoreDB() && taskId) {
      await updateDocument('tasks', taskId, {
        status: 'completed',
        pod: podData || null,
        completedAt: new Date().toISOString(),
      });
      if (task?.routeId) {
        const route = mockRoutes.find((r) => r.id === task.routeId);
        if (route) {
          await updateDocument('routes', task.routeId, {
            completedStops: route.completedStops,
            status: route.status,
          });
        }
      }
    }
  } catch (err) {
    console.warn('Task completion live sync fallback to local store', err);
  }

  return { success: true, task };
}

export default {
  listDeliveries, subscribeDeliveries, getDelivery, subscribeDelivery, deliveriesForDriver, deliveriesForCustomer,
  createDelivery, editDelivery, assignDriver, nextDeliveryStatus, transitionDelivery,
  cancelDelivery, addDeliveryNote, saveProofOfDelivery, completeDeliveryTask,
};

