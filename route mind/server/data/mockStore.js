/**
 * Demo-only in-memory store for APP_MODE=mock.
 * Never treated as production security.
 */

export const MOCK_USERS = {
  usr_admin_001: {
    uid: 'usr_admin_001',
    name: 'Sarah Mitchell',
    email: 'admin@routemind.ai',
    role: 'admin',
    companyId: 'comp_routemind',
  },
  usr_driver_001: {
    uid: 'usr_driver_001',
    name: 'Vikram Singh',
    email: 'driver@routemind.ai',
    role: 'driver',
    companyId: 'comp_routemind',
  },
  usr_driver_002: {
    uid: 'usr_driver_002',
    name: 'Arjun Das',
    email: 'arjun@routemind.ai',
    role: 'driver',
    companyId: 'comp_routemind',
  },
  usr_salesman_001: {
    uid: 'usr_salesman_001',
    name: 'James Carter',
    email: 'salesman@routemind.ai',
    role: 'salesman',
    companyId: 'comp_routemind',
  },
  usr_customer_001: {
    uid: 'usr_customer_001',
    name: 'Olivia Bennett',
    email: 'customer@routemind.ai',
    role: 'customer',
    companyId: 'comp_routemind',
  },
  usr_customer_002: {
    uid: 'usr_customer_002',
    name: 'Daniel Reed',
    email: 'daniel@routemind.ai',
    role: 'customer',
    companyId: 'comp_routemind',
  },
  usr_other_admin: {
    uid: 'usr_other_admin',
    name: 'External Tenant Admin',
    email: 'other@external.ai',
    role: 'admin',
    companyId: 'comp_other',
  },
};

export function createInitialMockState() {
  const pastIso = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
  const futureIso = new Date(Date.now() + 3 * 3600 * 1000).toISOString();

  return {
    depot: { id: 'depot', name: 'Central Hub (Kolkata)', lat: 22.5726, lng: 88.3639 },
    drivers: [
      {
        id: 'usr_driver_001',
        name: 'Vikram Singh',
        companyId: 'comp_routemind',
        status: 'available',
        location: { lat: 22.5801, lng: 88.3712 },
        vehicle: 'Freightliner Sprinter',
      },
      {
        id: 'usr_driver_002',
        name: 'Arjun Das',
        companyId: 'comp_routemind',
        status: 'on_trip',
        location: { lat: 22.5411, lng: 88.3522 },
        vehicle: 'Tata Ace EV',
      },
      {
        id: 'usr_other_driver',
        name: 'Other Co Driver',
        companyId: 'comp_other',
        status: 'available',
        location: { lat: 22.61, lng: 88.42 },
      },
    ],
    deliveries: [
      {
        id: 'DEL-101',
        companyId: 'comp_routemind',
        customerId: 'usr_customer_001',
        customerName: 'Olivia Bennett',
        driverId: 'usr_driver_001',
        salesmanId: 'usr_salesman_001',
        status: 'in_transit',
        deadline: pastIso,
        date: new Date().toISOString().slice(0, 10),
        location: { lat: 22.5867, lng: 88.4172 },
        address: 'Salt Lake Sector V, Kolkata',
      },
      {
        id: 'DEL-102',
        companyId: 'comp_routemind',
        customerId: 'usr_customer_002',
        customerName: 'Daniel Reed',
        driverId: null,
        salesmanId: 'usr_salesman_001',
        status: 'pending',
        deadline: futureIso,
        date: new Date().toISOString().slice(0, 10),
        location: { lat: 22.5958, lng: 88.2636 },
        address: 'Howrah Station Road, Howrah',
      },
      {
        id: 'DEL-103',
        companyId: 'comp_routemind',
        customerId: 'usr_customer_001',
        customerName: 'Olivia Bennett',
        driverId: 'usr_driver_002',
        salesmanId: 'usr_salesman_001',
        status: 'assigned',
        deadline: futureIso,
        date: new Date().toISOString().slice(0, 10),
        location: { lat: 22.528, lng: 88.3659 },
        address: 'Ballygunge Place, Kolkata',
      },
      {
        id: 'DEL-104',
        companyId: 'comp_routemind',
        customerId: 'usr_customer_002',
        customerName: 'Daniel Reed',
        driverId: 'usr_driver_001',
        salesmanId: 'usr_salesman_001',
        status: 'delivered',
        deadline: pastIso,
        actualArrivalTime: pastIso,
        date: new Date().toISOString().slice(0, 10),
        location: { lat: 22.4982, lng: 88.3133 },
        address: 'Behala Chowrasta, Kolkata',
      },
      {
        id: 'DEL-999',
        companyId: 'comp_other',
        customerId: 'usr_other_customer',
        customerName: 'External Customer',
        driverId: 'usr_other_driver',
        status: 'in_transit',
        deadline: pastIso,
        date: new Date().toISOString().slice(0, 10),
        location: { lat: 22.642, lng: 88.4312 },
        address: 'External Tenant Stop',
      },
    ],
    pendingRoleRequests: [
      {
        uid: 'usr_req_001',
        name: 'Rohan Roy',
        email: 'rohan@routemind.ai',
        requestedRole: 'driver',
        companyId: 'comp_routemind',
      },
    ],
  };
}
