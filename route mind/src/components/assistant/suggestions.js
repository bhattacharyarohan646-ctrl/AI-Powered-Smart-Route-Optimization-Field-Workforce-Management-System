import { USER_ROLES } from '../../constants/roles';

/**
 * Role-based quick suggestions strictly matching tools permitted for each role.
 */
export const ROLE_SUGGESTIONS = Object.freeze({
  [USER_ROLES.ADMIN]: [
    "Show today's late deliveries.",
    'Show all active deliveries.',
    'Compare route optimization algorithms for DEL-101, DEL-102, DEL-103.',
    'Optimize route for DEL-101, DEL-102, DEL-103 using 2-Opt.',
    'Check status for driver usr_driver_001.',
    'Simulate workload distribution across 3 drivers.',
    'Show pending role requests.',
  ],
  [USER_ROLES.DRIVER]: [
    'Show my assigned deliveries.',
    "Show today's late deliveries.",
    'Optimize my delivery route.',
    'What is my current driver status?',
  ],
  [USER_ROLES.SALESMAN]: [
    'Show all active deliveries.',
    "Show today's late deliveries.",
    'Compare route optimization algorithms for DEL-101, DEL-102, DEL-103.',
    'Simulate workload distribution across 2 drivers.',
  ],
  [USER_ROLES.CUSTOMER]: [
    'What is my current delivery status?',
    'What is my estimated arrival time for DEL-101?',
    'Show my orders.',
  ],
});

export function getSuggestionsForRole(role) {
  return ROLE_SUGGESTIONS[role] || ROLE_SUGGESTIONS[USER_ROLES.CUSTOMER];
}
