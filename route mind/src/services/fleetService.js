/**
 * Fleet service — Vehicles & Tasks. Backed entirely by Cloud Firestore via
 * firestoreService (audited docs, soft deletes, versioning). No mock paths.
 */
import { COLLECTIONS, TASK_STATUS, DOCUMENT_STATUS } from '../constants/firebase';
import { firestoreService } from '../firebase/firestoreService';
import { storageService } from '../firebase/storageService';
import { currentUserId } from '../firebase/schema';
import { where, orderBy, limit, serverTimestamp, arrayUnion } from 'firebase/firestore';

const notDeleted = [where('isDeleted', '==', false)];

/* ------------------------------- Vehicles ------------------------------- */

export const listVehicles = () =>
  firestoreService.getMany(COLLECTIONS.VEHICLES, [...notDeleted, orderBy('updatedAt', 'desc'), limit(200)]);

export function subscribeVehicles(onData, onError) {
  return firestoreService.subscribeQuery(
    COLLECTIONS.VEHICLES,
    [...notDeleted, orderBy('updatedAt', 'desc'), limit(200)],
    onData,
    onError
  );
}

export const getVehicle = (id) => firestoreService.getById(COLLECTIONS.VEHICLES, id);

export async function createVehicle(data) {
  return firestoreService.create(COLLECTIONS.VEHICLES, {
    name: data.name,
    type: data.type || 'van',
    plate: data.plate,
    capacityKg: Number(data.capacityKg) || 0,
    fuelType: data.fuelType || 'diesel',
    mileagePer100: Number(data.mileagePer100) || 0,
    odometer: Number(data.odometer) || 0,
    insuranceProvider: data.insuranceProvider || '',
    policyNumber: data.policyNumber || '',
    insuranceExpiry: data.insuranceExpiry || null,
    nextServiceDue: data.nextServiceDue || null,
    currentDriverId: data.currentDriverId || null,
    currentDriverName: data.currentDriverName || '',
    maintenanceLog: [],
    fuelLog: [],
  }, { status: data.status || DOCUMENT_STATUS.ACTIVE });
}

export const updateVehicle = (id, data) => firestoreService.update(COLLECTIONS.VEHICLES, id, data);
export const deactivateVehicle = (id) => firestoreService.softDelete(COLLECTIONS.VEHICLES, id);

/** Assign a vehicle to a driver. */
export function assignVehicle(vehicleId, driverId, driverName = '') {
  return firestoreService.update(COLLECTIONS.VEHICLES, vehicleId, {
    currentDriverId: driverId || null,
    currentDriverName: driverName || '',
  });
}

export function addMaintenanceEntry(vehicleId, entry) {
  return firestoreService.update(COLLECTIONS.VEHICLES, vehicleId, {
    maintenanceLog: arrayUnion({
      date: entry.date || new Date().toISOString(),
      type: entry.type || 'service',
      cost: Number(entry.cost) || 0,
      notes: entry.notes || '',
      by: currentUserId() || 'system',
    }),
  });
}

export function addFuelEntry(vehicleId, entry) {
  return firestoreService.update(COLLECTIONS.VEHICLES, vehicleId, {
    fuelLog: arrayUnion({
      date: entry.date || new Date().toISOString(),
      litres: Number(entry.litres) || 0,
      cost: Number(entry.cost) || 0,
      odometer: Number(entry.odometer) || 0,
    }),
  });
}

export function uploadVehicleImage(vehicleId, file, onProgress) {
  return storageService.uploadByKind(file, 'vehicle', { vehicleId }, onProgress);
}

/* -------------------------------- Tasks --------------------------------- */

export const listTasks = (driverId) =>
  firestoreService.getMany(
    COLLECTIONS.TASKS,
    driverId
      ? [...notDeleted, where('driverId', '==', driverId), orderBy('dueDate', 'asc'), limit(200)]
      : [...notDeleted, orderBy('dueDate', 'asc'), limit(200)]
  );

export function subscribeTasks(driverId, onData, onError) {
  let targetDriverId = driverId;
  let dataCb = onData;
  let errCb = onError;
  if (typeof driverId === 'function') {
    targetDriverId = null;
    dataCb = driverId;
    errCb = onData;
  }
  const constraints = targetDriverId
    ? [...notDeleted, where('driverId', '==', targetDriverId), orderBy('dueDate', 'asc'), limit(200)]
    : [...notDeleted, orderBy('dueDate', 'asc'), limit(200)];
  return firestoreService.subscribeQuery(COLLECTIONS.TASKS, constraints, dataCb, errCb);
}

function taskPayload(data) {
  return {
    title: data.title,
    description: data.description || '',
    driverId: data.driverId || null,
    driverName: data.driverName || '',
    priority: data.priority || 'medium',
    dueDate: data.dueDate || new Date().toISOString(),
    recurrence: data.recurrence || 'none', // none | daily | weekly | monthly
    completedAt: null,
  };
}

export async function createTask(data) {
  return firestoreService.create(COLLECTIONS.TASKS, taskPayload(data), { status: TASK_STATUS.PENDING });
}

export const updateTask = (id, data) => firestoreService.update(COLLECTIONS.TASKS, id, data);

function nextOccurrence(iso, recurrence) {
  const d = new Date(iso);
  if (recurrence === 'daily') d.setDate(d.getDate() + 1);
  else if (recurrence === 'weekly') d.setDate(d.getDate() + 7);
  else if (recurrence === 'monthly') d.setMonth(d.getMonth() + 1);
  else return null;
  return d.toISOString();
}

/** Complete a task; recurring tasks automatically spawn their next occurrence. */
export async function completeTask(task) {
  await firestoreService.update(COLLECTIONS.TASKS, task.id, {
    status: TASK_STATUS.COMPLETED,
    completedAt: serverTimestamp(),
  });
  const next = nextOccurrence(task.dueDate, task.recurrence);
  if (next) {
    await firestoreService.create(
      COLLECTIONS.TASKS,
      taskPayload({ ...task, dueDate: next }),
      { status: TASK_STATUS.PENDING }
    );
  }
}

export async function cancelTask(id) {
  await firestoreService.update(COLLECTIONS.TASKS, id, { status: TASK_STATUS.CANCELLED });
}

export default {
  listVehicles, subscribeVehicles, getVehicle, createVehicle, updateVehicle, deactivateVehicle, assignVehicle,
  addMaintenanceEntry, addFuelEntry, uploadVehicleImage,
  listTasks, subscribeTasks, createTask, updateTask, completeTask, cancelTask,
};
