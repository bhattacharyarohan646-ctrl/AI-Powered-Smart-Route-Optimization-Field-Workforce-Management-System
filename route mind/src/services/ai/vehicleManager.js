/**
 * Vehicle Management Engine.
 *
 * Stores vehicle records (type, capacity, fuel type, mileage, maintenance
 * date, insurance expiry) and intelligently recommends the most suitable
 * vehicle for a given delivery requirement.
 *
 * The recommendation scores each vehicle against the required load, preferred
 * fuel type, and maintenance/insurance status, returning a ranked list with a
 * transparent rationale.
 */

import { VEHICLE_TYPES, FUEL_TYPES } from './constants';

/**
 * Build a normalized vehicle record with defaults.
 * @param {object} vehicle
 * @returns {object}
 */
export function normalizeVehicle(vehicle = {}) {
  const typeMeta = VEHICLE_TYPES.find((v) => v.id === vehicle.type) || VEHICLE_TYPES[1];
  return {
    id: vehicle.id,
    name: vehicle.name,
    type: vehicle.type || typeMeta.id,
    typeLabel: vehicle.typeLabel || typeMeta.label,
    capacity: vehicle.capacity ?? typeMeta.capacity,
    fuelType: vehicle.fuelType ?? typeMeta.fuelType,
    mileagePer100: vehicle.mileagePer100 ?? vehicle.mileage ?? typeMeta.avgMileagePer100,
    maintenanceDate: vehicle.maintenanceDate || vehicle.lastMaintenance || null,
    insuranceExpiry: vehicle.insuranceExpiry || vehicle.insuranceExpires || null,
    status: vehicle.status || 'operational',
    plate: vehicle.plate || '',
    assignedDriverId: vehicle.assignedDriverId || null,
    ...vehicle,
  };
}

/**
 * Score a vehicle against a delivery requirement.
 * @param {object} vehicle - normalized vehicle
 * @param {object} requirement
 * @param {number} requirement.weight - required load (kg / units)
 * @param {string} [requirement.fuelType] - preferred fuel type
 * @param {boolean} [requirement.refrigerated]
 * @returns {object} { vehicle, score, factors }
 */
function scoreVehicle(vehicle, requirement) {
  const w = requirement.weight ?? 1;
  const preferredFuel = requirement.fuelType;

  // Capacity fit.
  const capacityScore = vehicle.capacity >= w ? 1 : vehicle.capacity / Math.max(1, w);

  // Fuel fit.
  const fuelScore = preferredFuel ? (vehicle.fuelType === preferredFuel ? 1 : 0.4) : 0.8;

  // Refrigerated requirement.
  let refrigeratedScore = 0.8;
  if (requirement.refrigerated) {
    refrigeratedScore = vehicle.type === 'refrigerated' ? 1 : 0;
  } else if (vehicle.type === 'refrigerated') {
    refrigeratedScore = 0.6; // not ideal for general loads
  }

  // Maintenance status (recent maintenance = better).
  let maintenanceScore = 0.8;
  if (vehicle.maintenanceDate) {
    const ageDays = (Date.now() - new Date(vehicle.maintenanceDate).getTime()) / 86400000;
    maintenanceScore = ageDays < 90 ? 1 : ageDays < 180 ? 0.8 : 0.5;
  }

  // Insurance status.
  let insuranceScore = 0.8;
  if (vehicle.insuranceExpiry) {
    const daysLeft = (new Date(vehicle.insuranceExpiry).getTime() - Date.now()) / 86400000;
    insuranceScore = daysLeft > 90 ? 1 : daysLeft > 30 ? 0.7 : daysLeft > 0 ? 0.4 : 0;
  }

  // Operational gating.
  if (vehicle.status === 'maintenance' || vehicle.status === 'out_of_service') {
    return { vehicle, score: 0, factors: { capacityScore, fuelScore, refrigeratedScore, maintenanceScore, insuranceScore } };
  }

  const score =
    capacityScore * 0.4 +
    fuelScore * 0.15 +
    refrigeratedScore * 0.2 +
    maintenanceScore * 0.15 +
    insuranceScore * 0.1;

  return { vehicle, score: round(score), factors: { capacityScore, fuelScore, refrigeratedScore, maintenanceScore, insuranceScore } };
}

/**
 * Recommend vehicles for a delivery requirement.
 * @param {Array<object>} vehicles
 * @param {object} requirement - { weight, fuelType, refrigerated }
 * @param {object} [options]
 * @returns {object} { recommendations, best, rationale }
 */
export function recommendVehicle(vehicles = [], requirement = {}, options = {}) {
  const normalized = vehicles.map(normalizeVehicle);
  const scored = normalized
    .map((v) => scoreVehicle(v, requirement))
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  const recommendations = scored.map((s, i) => ({
    rank: i + 1,
    vehicle: s.vehicle,
    score: s.score,
  }));

  const best = scored[0]?.vehicle || null;
  return {
    recommendations,
    best,
    rationale: best
      ? `Recommended ${best.name || best.typeLabel} (capacity ${best.capacity}, score ${scored[0].score.toFixed(2)}).`
      : 'No suitable vehicle found for the delivery requirement.',
    scanned: normalized.length,
  };
}

/**
 * Fleet health summary.
 * @param {Array<object>} vehicles
 * @returns {object}
 */
export function fleetHealthSummary(vehicles = []) {
  const normalized = vehicles.map(normalizeVehicle);
  const operational = normalized.filter((v) => v.status === 'operational').length;
  const maintenance = normalized.filter((v) => v.status === 'maintenance').length;
  const outOfService = normalized.filter((v) => v.status === 'out_of_service').length;
  const expiringInsurance = normalized.filter((v) => {
    if (!v.insuranceExpiry) return false;
    const daysLeft = (new Date(v.insuranceExpiry).getTime() - Date.now()) / 86400000;
    return daysLeft > 0 && daysLeft <= 30;
  }).length;
  const dueMaintenance = normalized.filter((v) => {
    if (!v.maintenanceDate) return true;
    const ageDays = (Date.now() - new Date(v.maintenanceDate).getTime()) / 86400000;
    return ageDays > 180;
  }).length;

  return {
    total: normalized.length,
    operational,
    maintenance,
    outOfService,
    expiringInsurance,
    dueMaintenance,
    utilizationRate: normalized.length ? round((operational / normalized.length) * 100) : 0,
  };
}

const round = (n) => Math.round(n * 100) / 100;

export default {
  recommendVehicle,
  fleetHealthSummary,
  normalizeVehicle,
};
