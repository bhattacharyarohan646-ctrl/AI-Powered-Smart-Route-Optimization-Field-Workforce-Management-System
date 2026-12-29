/**
 * Status and enum constants used across the app
 */

export const STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  DELAYED: 'delayed',
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  ON_TRIP: 'on_trip',
  AVAILABLE: 'available',
  OFFLINE: 'offline',
  DELIVERED: 'delivered',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  AT_WAREHOUSE: 'at_warehouse',
  RETURNED: 'returned',
};

export const STATUS_LABELS = {
  [STATUS.PENDING]: 'Pending',
  [STATUS.IN_PROGRESS]: 'In Progress',
  [STATUS.COMPLETED]: 'Completed',
  [STATUS.CANCELLED]: 'Cancelled',
  [STATUS.DELAYED]: 'Delayed',
  [STATUS.ACTIVE]: 'Active',
  [STATUS.INACTIVE]: 'Inactive',
  [STATUS.ON_TRIP]: 'On Trip',
  [STATUS.AVAILABLE]: 'Available',
  [STATUS.OFFLINE]: 'Offline',
  [STATUS.DELIVERED]: 'Delivered',
  [STATUS.OUT_FOR_DELIVERY]: 'Out for Delivery',
  [STATUS.AT_WAREHOUSE]: 'At Warehouse',
  [STATUS.RETURNED]: 'Returned',
};

export const STATUS_COLORS = {
  [STATUS.PENDING]: 'warning',
  [STATUS.IN_PROGRESS]: 'primary',
  [STATUS.COMPLETED]: 'success',
  [STATUS.CANCELLED]: 'danger',
  [STATUS.DELAYED]: 'danger',
  [STATUS.ACTIVE]: 'success',
  [STATUS.INACTIVE]: 'default',
  [STATUS.ON_TRIP]: 'primary',
  [STATUS.AVAILABLE]: 'success',
  [STATUS.OFFLINE]: 'default',
  [STATUS.DELIVERED]: 'success',
  [STATUS.OUT_FOR_DELIVERY]: 'primary',
  [STATUS.AT_WAREHOUSE]: 'warning',
  [STATUS.RETURNED]: 'default',
};

export const ATTENDANCE_STATUS = {
  PRESENT: 'present',
  ABSENT: 'absent',
  LATE: 'late',
  LEAVE: 'leave',
  HOLIDAY: 'holiday',
};

export const DELIVERY_TYPES = {
  PICKUP: 'pickup',
  DELIVERY: 'delivery',
  RETURN: 'return',
  REPAIR: 'repair',
  SERVICE: 'service',
};
