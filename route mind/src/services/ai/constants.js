/**
 * RouteMind AI — Enterprise AI Decision Engine constants.
 *
 * Centralized, tunable configuration for the AI decision layer. Keeping these
 * here allows business rules to change without touching engine logic.
 */

/**
 * Driver Performance Engine weights.
 * Higher weight = more influence on the overall performance score (0..100).
 */
export const PERFORMANCE_WEIGHTS = {
  ON_TIME_RATE: 1.0, // % of deliveries completed on time
  AVG_DELIVERY_TIME: 0.8, // lower avg per-stop time is better
  DISTANCE_EFFICIENCY: 0.6, // km per delivery (lower = more efficient)
  FUEL_EFFICIENCY: 0.5, // litres per 100km (lower = better)
  ATTENDANCE: 0.9, // % of scheduled shifts attended
  RATING: 0.7, // customer rating 0..5
  COMPLETION_RATE: 1.0, // % of assigned tasks completed
  CANCELLATION_PENALTY: 0.5, // higher cancellation lowers score
};

/**
 * Predictive Alert thresholds and severities.
 */
export const ALERT_THRESHOLDS = {
  // Likely-late: % over expected arrival window.
  LIKELY_LATE_MINUTES: 15,
  // Driver inactivity: no movement for N minutes.
  INACTIVITY_MINUTES: 20,
  // Vehicle idle: stationary for N minutes at a stop/probe.
  VEHICLE_IDLE_MINUTES: 30,
  // Route deviation: km off the assigned polyline.
  DEVIATION_KM: 2.0,
  // GPS signal loss: no fix for N seconds.
  GPS_LOSS_SECONDS: 120,
  // Long stop duration: service time over N minutes.
  LONG_STOP_MINUTES: 45,
  // Traffic delay: % travel-time increase over baseline.
  TRAFFIC_INCREASE_PCT: 15,
};

export const ALERT_SEVERITY = {
  CRITICAL: 'critical',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
};

/**
 * Task Scheduler fairness weights.
 * Used to balance workload across drivers and avoid overloading any single
 * driver.
 */
export const SCHEDULER_WEIGHTS = {
  CURRENT_WORKLOAD: 1.4, // fewer in-progress tasks is better
  CAPACITY_UTILIZATION: 1.0,
  WORKING_HOURS_LEFT: 1.2,
  PRIORITY_DEMAND: 0.8, // high-priority deliveries bias toward high performers
  PERFORMANCE_SCORE: 0.9,
  PROXIMITY: 0.7,
};

/**
 * Vehicle Management constants.
 */
export const VEHICLE_TYPES = [
  { id: 'pickup', label: 'Pickup Truck', capacity: 800, fuelType: 'diesel', avgMileagePer100: 11.0 },
  { id: 'van', label: 'Delivery Van', capacity: 1200, fuelType: 'diesel', avgMileagePer100: 12.5 },
  { id: 'sprinter', label: 'Sprinter', capacity: 1800, fuelType: 'diesel', avgMileagePer100: 13.0 },
  { id: 'box', label: 'Box Truck', capacity: 3500, fuelType: 'diesel', avgMileagePer100: 18.0 },
  { id: 'refrigerated', label: 'Refrigerated Truck', capacity: 3000, fuelType: 'diesel', avgMileagePer100: 20.0 },
  { id: 'motorcycle', label: 'Motorcycle', capacity: 120, fuelType: 'petrol', avgMileagePer100: 4.0 },
];

export const FUEL_TYPES = ['petrol', 'diesel', 'electric', 'hybrid', 'cng'];

/**
 * Notification templates used by the Notification Engine.
 * Each template returns a { title, message } pair for a given actor.
 */
export const NOTIFICATION_TEMPLATES = {
  // Admin notifications.
  ADMIN_DRIVER_INACTIVE: (ctx) => ({
    title: 'Driver Inactive',
    message: `${ctx.driverName} has been inactive for ${ctx.minutes} minutes.`,
    type: 'alert',
  }),
  ADMIN_DRIVER_LATE: (ctx) => ({
    title: 'Driver Running Late',
    message: `${ctx.driverName} is likely to be late on ${ctx.routeCode || 'the route'}.`,
    type: 'alert',
  }),
  ADMIN_ROUTE_CHANGED: (ctx) => ({
    title: 'Route Recalculated',
    message: `Route ${ctx.routeCode || ''} was re-optimized by the AI engine.`,
    type: 'route',
  }),
  ADMIN_EMERGENCY: (ctx) => ({
    title: 'Emergency Detected',
    message: `${ctx.driverName} reported an emergency on route ${ctx.routeCode || ''}.`,
    type: 'emergency',
  }),
  ADMIN_DELIVERY_CANCELLED: (ctx) => ({
    title: 'Delivery Cancelled',
    message: `Delivery ${ctx.orderId || ''} was cancelled and removed from the route.`,
    type: 'alert',
  }),
  ADMIN_DELIVERY_COMPLETED: (ctx) => ({
    title: 'Delivery Completed',
    message: `${ctx.driverName} completed delivery ${ctx.orderId || ''}.`,
    type: 'success',
  }),
  ADMIN_DRIVER_OFFLINE: (ctx) => ({
    title: 'Driver Offline',
    message: `${ctx.driverName} has gone offline.`,
    type: 'alert',
  }),

  // Driver notifications.
  DRIVER_NEW_ASSIGNMENT: (ctx) => ({
    title: 'New Assignment',
    message: `You have been assigned route ${ctx.routeCode || ''} (${ctx.stopCount || 0} stops).`,
    type: 'assignment',
  }),
  DRIVER_ROUTE_UPDATED: (ctx) => ({
    title: 'Route Updated',
    message: `Your route has been re-optimized. New ETA: ${ctx.eta || 'updated'}.`,
    type: 'route',
  }),
  DRIVER_TRAFFIC_ALERT: (ctx) => ({
    title: 'Traffic Alert',
    message: `Heavy traffic detected on your route. ${ctx.suggestion || 'Consider an alternate route.'}`,
    type: 'alert',
  }),
  DRIVER_CUSTOMER_UNAVAILABLE: (ctx) => ({
    title: 'Customer Unavailable',
    message: `Customer at ${ctx.address || 'your next stop'} is unavailable. No response received.`,
    type: 'alert',
  }),

  // Customer notifications.
  CUSTOMER_DRIVER_ASSIGNED: (ctx) => ({
    title: 'Driver Assigned',
    message: `Driver ${ctx.driverName} has been assigned to your delivery ${ctx.orderId || ''}.`,
    type: 'delivery',
  }),
  CUSTOMER_DRIVER_STARTED: (ctx) => ({
    title: 'Delivery Started',
    message: `Driver ${ctx.driverName} has started your delivery ${ctx.orderId || ''}.`,
    type: 'delivery',
  }),
  CUSTOMER_DRIVER_NEARBY: (ctx) => ({
    title: 'Driver Nearby',
    message: `Driver ${ctx.driverName} is near your location. ETA ${ctx.eta || 'soon'}.`,
    type: 'delivery',
  }),
  CUSTOMER_DELIVERY_COMPLETED: (ctx) => ({
    title: 'Delivery Completed',
    message: `Your order ${ctx.orderId || ''} has been delivered.`,
    type: 'success',
  }),
  CUSTOMER_ETA_CHANGED: (ctx) => ({
    title: 'ETA Updated',
    message: `Your delivery ETA has changed to ${ctx.eta || 'a new time'}.`,
    type: 'delivery',
  }),
};

/**
 * Report types supported by the Report Generator.
 */
export const REPORT_TYPES = {
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  DRIVER: 'driver',
  ROUTE: 'route',
  DELIVERY: 'delivery',
  ATTENDANCE: 'attendance',
  PERFORMANCE: 'performance',
};

export const REPORT_TYPE_LABELS = {
  [REPORT_TYPES.DAILY]: 'Daily Report',
  [REPORT_TYPES.WEEKLY]: 'Weekly Report',
  [REPORT_TYPES.MONTHLY]: 'Monthly Report',
  [REPORT_TYPES.DRIVER]: 'Driver Report',
  [REPORT_TYPES.ROUTE]: 'Route Report',
  [REPORT_TYPES.DELIVERY]: 'Delivery Report',
  [REPORT_TYPES.ATTENDANCE]: 'Attendance Report',
  [REPORT_TYPES.PERFORMANCE]: 'Performance Report',
};

/**
 * AI Insights scoring reference.
 */
export const INSIGHT_IMPACT = {
  HIGH: 'HIGH',
  MEDIUM: 'MEDIUM',
  LOW: 'LOW',
};
