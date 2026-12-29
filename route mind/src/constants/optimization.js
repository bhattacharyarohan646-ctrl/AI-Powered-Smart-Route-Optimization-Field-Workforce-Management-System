/**
 * Optimization engine constants.
 * Centralized configuration for the AI Route Optimization Engine.
 * Keeping these configurable allows tuning without touching engine logic.
 */

/**
 * Additive safeguards for backward compatibility.
 * The existing five priorities remain; unreferenced new keys are appended at
 * the end so older consumers (which iterate the known set) are unaffected.
 */

/**
 * Delivery priority levels.
 * Higher priority stops are biased to appear earlier in the optimized route.
 *
 * Enterprise tiers (non-destructive additions):
 *   - EMERGENCY: highest — must be serviced immediately (e.g. medical).
 *   - SCHEDULED: a fixed time-window delivery (kept in the base set here).
 *   - EXPRESS:   same-day / fast delivery.
 */
export const DELIVERY_PRIORITY = {
  ABSOLUTE: 'absolute', // ultimate tier (used by EMERGENCY internally)
  URGENT: 'urgent',
  VIP: 'vip',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
  // Enterprise additions (non-destructive).
  EMERGENCY: 'emergency',
  SCHEDULED: 'scheduled',
  EXPRESS: 'express',
};

/**
 * Priority ordering. Lower rank = serviced first.
 * The enterprise tiers are introduced at the top while preserving the original
 * relative order of the base five so existing behavior is unchanged.
 */
export const DELIVERY_PRIORITY_ORDER = {
  [DELIVERY_PRIORITY.EMERGENCY]: -1,
  [DELIVERY_PRIORITY.ABSOLUTE]: 0,
  [DELIVERY_PRIORITY.URGENT]: 1,
  [DELIVERY_PRIORITY.VIP]: 2,
  [DELIVERY_PRIORITY.HIGH]: 3,
  [DELIVERY_PRIORITY.MEDIUM]: 4,
  [DELIVERY_PRIORITY.LOW]: 5,
  [DELIVERY_PRIORITY.SCHEDULED]: 6,
  [DELIVERY_PRIORITY.EXPRESS]: 7,
};

export const DELIVERY_PRIORITY_LABELS = {
  [DELIVERY_PRIORITY.EMERGENCY]: 'Emergency',
  [DELIVERY_PRIORITY.ABSOLUTE]: 'Absolute',
  [DELIVERY_PRIORITY.URGENT]: 'Urgent',
  [DELIVERY_PRIORITY.VIP]: 'VIP',
  [DELIVERY_PRIORITY.HIGH]: 'High',
  [DELIVERY_PRIORITY.MEDIUM]: 'Medium',
  [DELIVERY_PRIORITY.LOW]: 'Low',
  [DELIVERY_PRIORITY.SCHEDULED]: 'Scheduled',
  [DELIVERY_PRIORITY.EXPRESS]: 'Express',
};

export const DELIVERY_PRIORITY_COLORS = {
  [DELIVERY_PRIORITY.EMERGENCY]: 'danger',
  [DELIVERY_PRIORITY.ABSOLUTE]: 'danger',
  [DELIVERY_PRIORITY.URGENT]: 'danger',
  [DELIVERY_PRIORITY.VIP]: 'secondary',
  [DELIVERY_PRIORITY.HIGH]: 'warning',
  [DELIVERY_PRIORITY.MEDIUM]: 'primary',
  [DELIVERY_PRIORITY.LOW]: 'default',
  [DELIVERY_PRIORITY.SCHEDULED]: 'primary',
  [DELIVERY_PRIORITY.EXPRESS]: 'warning',
};

/**
 * Objective weights for the route cost function.
 * The TSP solver minimizes the weighted sum:
 *   cost = w_distance * distance + w_time * time + w_fuel * fuel
 *          + w_workload * workloadPenalty + w_delay * delayPenalty
 * Tune these to change what "optimal" means for the business.
 */
export const OBJECTIVE_WEIGHTS = {
  DISTANCE: 1.0,
  TIME: 1.2,
  FUEL: 0.8,
  WORKLOAD: 0.4,
  DELAY: 1.5,
};

/**
 * TSP solver configuration.
 */
export const SOLVER_CONFIG = {
  // Nearest-neighbor always runs first as a strong construction heuristic.
  NEAREST_NEIGHBOR: true,
  // 2-opt local search to refine the tour.
  TWO_OPT: true,
  // Simulated annealing for larger problem sizes to escape local minima.
  SIMULATED_ANNEALING: true,
  // Above this stop count (excluding warehouse), enable simulated annealing.
  ANNEALING_THRESHOLD: 12,
  // Max iterations for annealing (scales but bounded for responsiveness).
  ANNEALING_MAX_ITERATIONS: 4000,
  // Starting temperature for annealing.
  ANNEALING_START_TEMP: 100,
  // Cooling factor.
  ANNEALING_COOLING: 0.998,
  // Max iterations for 2-opt.
  TWO_OPT_MAX_ITERATIONS: 200,
};

/**
 * Driver assignment factor weights.
 * A higher weight means that factor matters more when picking the best driver.
 */
export const DRIVER_ASSIGNMENT_WEIGHTS = {
  DISTANCE_TO_WAREHOUSE: 1.0,
  AVAILABILITY: 1.4,
  WORKLOAD: 1.2,
  CAPACITY: 0.9,
  VEHICLE_TYPE: 0.6,
  WORKING_HOURS: 1.1,
  RATING: 0.7,
  CURRENT_TASKS: 1.3,
  ESTIMATED_FINISH: 1.0,
};

/**
 * Travel defaults used when Google Maps traffic data is unavailable.
 * Road factor approximates real driving distance vs straight-line distance.
 */
export const TRAVEL = {
  ROAD_FACTOR: 1.25,
  // Average urban delivery speed in km/h.
  AVG_SPEED_KMH: 32,
  // Traffic multiplier applied to base duration (1 = no traffic).
  TRAFFIC_MULTIPLIER: 1.12,
  // Average fuel consumption litres / 100km for a delivery van.
  FUEL_L_PER_100KM: 11.5,
  // Indicative fuel price per litre (INR); configure per operating region.
  FUEL_PRICE_PER_L: 102,
  // Workload penalty seconds added per km of driver fatigue proxy.
  WORKLOAD_PER_KM: 0.5,
  // Fixed service time per stop in seconds.
  SERVICE_TIME_S: 360,
};

/**
 * Recalculation triggers — reasons the engine should re-optimize a route.
 */
export const RECALCULATION_TRIGGERS = {
  NEW_DELIVERY: 'new_delivery',
  DELIVERY_CANCELLED: 'delivery_cancelled',
  DRIVER_SKIPPED_STOP: 'driver_skipped_stop',
  TRAFFIC_INCREASED: 'traffic_increased',
  ROAD_CLOSED: 'road_closed',
  DRIVER_DEVIATED: 'driver_deviated',
  ADDRESS_CHANGED: 'address_changed',
};

export const RECALCULATION_TRIGGER_LABELS = {
  [RECALCULATION_TRIGGERS.NEW_DELIVERY]: 'New delivery assigned',
  [RECALCULATION_TRIGGERS.DELIVERY_CANCELLED]: 'Delivery cancelled',
  [RECALCULATION_TRIGGERS.DRIVER_SKIPPED_STOP]: 'Driver skipped stop',
  [RECALCULATION_TRIGGERS.TRAFFIC_INCREASED]: 'Traffic increased',
  [RECALCULATION_TRIGGERS.ROAD_CLOSED]: 'Road closed',
  [RECALCULATION_TRIGGERS.DRIVER_DEVIATED]: 'Driver deviated',
  [RECALCULATION_TRIGGERS.ADDRESS_CHANGED]: 'Address changed',
};

/**
 * Optimization modes supported by the AI Decision Engine.
 */
export const OPTIMIZATION_MODES = {
  SHORTEST: 'shortest', // minimize distance
  FASTEST: 'fastest', // minimize time
  BALANCED: 'balanced', // default weighted objective
  FUEL_EFFICIENT: 'fuel_efficient', // minimize fuel
};

/**
 * Default warehouse (central depot) coordinates.
 */
export const DEFAULT_WAREHOUSE = {
  id: 'wh_001',
  name: 'Bengaluru Central Hub',
  address: 'Peenya Industrial Area, Bengaluru, Karnataka 560058',
  location: { lat: 13.0285, lng: 77.5197 },
};
