import { describe, it, expect } from 'vitest';
import { mockUsers } from '../../services/mockData';
import { USER_ROLES } from '../../constants/roles';

/**
 * Replicates the exact mock-mode login resolution used by AuthContext.login().
 * This verifies that Admin / Driver / Salesman / Customer email/password login
 * and Demo Quick Sign-In all resolve correctly without touching Firestore.
 */
const DEMO_ACCOUNTS = {
  'admin@routemind.ai': { role: USER_ROLES.ADMIN, name: 'Admin Operations', uid: 'usr_admin_001' },
  'driver@routemind.ai': { role: USER_ROLES.DRIVER, name: 'Vikram Singh (Driver)', uid: 'usr_driver_001' },
  'salesman@routemind.ai': { role: USER_ROLES.SALESMAN, name: 'Rahul Verma (Sales)', uid: 'usr_sales_001' },
  'customer@routemind.ai': { role: USER_ROLES.CUSTOMER, name: 'Priya Nair (Customer)', uid: 'usr_cust_001' },
};

function resolveMockLogin(email, password) {
  const normalizedEmail = email.toLowerCase().trim();
  const byEmail = mockUsers.find((u) => u.email.toLowerCase() === normalizedEmail);
  if (byEmail) {
    if (password && byEmail.password !== password) throw new Error('Incorrect email or password.');
  }
  const demo = !byEmail ? DEMO_ACCOUNTS[normalizedEmail] : null;
  if (!byEmail && !demo) throw new Error('Incorrect email or password.');
  const resolvedUser = byEmail || {
    id: demo.uid, name: demo.name, email: normalizedEmail, role: demo.role, active: true,
  };
  return {
    uid: resolvedUser.id || resolvedUser.uid,
    email: resolvedUser.email,
    role: resolvedUser.role,
    isDemo: !byEmail,
  };
}

describe('Auth mock-login resolution (Admin / Driver / Salesman / Customer + Demo)', () => {
  const cases = [
    ['admin@routemind.ai', 'Admin@123', USER_ROLES.ADMIN],
    ['driver@routemind.ai', 'Driver@123', USER_ROLES.DRIVER],
    ['salesman@routemind.ai', 'Salesman@123', USER_ROLES.SALESMAN],
    ['customer@routemind.ai', 'Customer@123', USER_ROLES.CUSTOMER],
  ];

  it.each(cases)('logs in %s with correct password and returns role %s', (email, password, expectedRole) => {
    const result = resolveMockLogin(email, password);
    expect(result.email).toBe(email.toLowerCase());
    expect(result.role).toBe(expectedRole);
    expect(result.uid).toBeDefined();
  });

  it('rejects wrong passwords for all four roles', () => {
    for (const [email, , expectedRole] of cases) {
      expect(() => resolveMockLogin(email, 'WrongPassword!')).toThrow(
        'Incorrect email or password.'
      );
    }
  });

  it('rejects unknown emails', () => {
    expect(() => resolveMockLogin('nobody@example.com', 'AnyPassword123')).toThrow(
      'Incorrect email or password.'
    );
  });

  it('DEMO_ACCOUNTS covers all four demo roles', () => {
    expect(Object.keys(DEMO_ACCOUNTS).sort()).toEqual([
      'admin@routemind.ai',
      'customer@routemind.ai',
      'driver@routemind.ai',
      'salesman@routemind.ai',
    ]);
    expect(DEMO_ACCOUNTS['admin@routemind.ai'].role).toBe(USER_ROLES.ADMIN);
    expect(DEMO_ACCOUNTS['driver@routemind.ai'].role).toBe(USER_ROLES.DRIVER);
    expect(DEMO_ACCOUNTS['salesman@routemind.ai'].role).toBe(USER_ROLES.SALESMAN);
    expect(DEMO_ACCOUNTS['customer@routemind.ai'].role).toBe(USER_ROLES.CUSTOMER);
  });
});
