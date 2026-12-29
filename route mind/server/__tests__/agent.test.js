import { describe, it, expect, beforeEach } from 'vitest';
import { createDataAccess, resetMockState } from '../services/dataAccess.js';
import { ConfirmationStore } from '../agent/confirmationStore.js';
import { executeToolCall, executeConfirmedProposal } from '../agent/tools.js';
import { runAgentLoop } from '../agent/agentLoop.js';
import { MOCK_USERS } from '../data/mockStore.js';

describe('Stage B — AI Assistant Backend Security, Tools & Agent Loop', () => {
  let dataAccess;
  let confirmationStore;

  const admin = MOCK_USERS.usr_admin_001;
  const driver1 = MOCK_USERS.usr_driver_001;
  const customer1 = MOCK_USERS.usr_customer_001;
  const customer2 = MOCK_USERS.usr_customer_002;
  const otherAdmin = MOCK_USERS.usr_other_admin;

  beforeEach(() => {
    resetMockState();
    dataAccess = createDataAccess({ mode: 'mock' });
    confirmationStore = new ConfirmationStore();
  });

  it('1. Customer cannot read another customer order', async () => {
    // DEL-102 belongs to usr_customer_002
    await expect(
      executeToolCall({
        toolName: 'getOrderStatus',
        rawArgs: { orderId: 'DEL-102' },
        user: customer1,
        dataAccess,
        confirmationStore,
      })
    ).rejects.toThrow(/only view their own orders/i);
  });

  it('2. Customer cannot call write tools', async () => {
    await expect(
      executeToolCall({
        toolName: 'assignDelivery',
        rawArgs: { deliveryId: 'DEL-101', driverId: 'usr_driver_001' },
        user: customer1,
        dataAccess,
        confirmationStore,
      })
    ).rejects.toThrow(/not authorized/i);

    await expect(
      executeToolCall({
        toolName: 'updateDeliveryStatus',
        rawArgs: { deliveryId: 'DEL-101', status: 'delivered' },
        user: customer1,
        dataAccess,
        confirmationStore,
      })
    ).rejects.toThrow(/not authorized/i);
  });

  it('3. Unauthorized driver cannot access another driver delivery', async () => {
    // DEL-103 is assigned to usr_driver_002
    await expect(
      executeToolCall({
        toolName: 'getOrderStatus',
        rawArgs: { orderId: 'DEL-103' },
        user: driver1,
        dataAccess,
        confirmationStore,
      })
    ).rejects.toThrow(/own assigned deliveries/i);
  });

  it('4. Cross-company data access is blocked', async () => {
    // DEL-999 belongs to comp_other; comp_routemind admin cannot read it
    await expect(
      executeToolCall({
        toolName: 'getOrderStatus',
        rawArgs: { orderId: 'DEL-999' },
        user: admin,
        dataAccess,
        confirmationStore,
      })
    ).rejects.toThrow(/not found in your company/i);

    // comp_other admin cannot read comp_routemind DEL-101
    await expect(
      executeToolCall({
        toolName: 'getOrderStatus',
        rawArgs: { orderId: 'DEL-101' },
        user: otherAdmin,
        dataAccess,
        confirmationStore,
      })
    ).rejects.toThrow(/not found in your company/i);
  });

  it('5. Invalid arguments are rejected', async () => {
    await expect(
      executeToolCall({
        toolName: 'whatIf',
        rawArgs: { driverCount: 0 },
        user: admin,
        dataAccess,
        confirmationStore,
      })
    ).rejects.toThrow();

    await expect(
      executeToolCall({
        toolName: 'optimizeRoute',
        rawArgs: { stopIds: ['DEL-101'] }, // requires >= 2
        user: admin,
        dataAccess,
        confirmationStore,
      })
    ).rejects.toThrow(/At least 2/i);
  });

  it('6. Write tool does not execute without confirmation', async () => {
    const res = await executeToolCall({
      toolName: 'assignDelivery',
      rawArgs: { deliveryId: 'DEL-102', driverId: 'usr_driver_001' },
      user: admin,
      dataAccess,
      confirmationStore,
    });

    expect(res.requiresConfirmation).toBe(true);
    expect(res.proposal.confirmationToken).toBeTruthy();

    // Verify DB record was NOT modified yet
    const unchanged = await dataAccess.getDeliveryById('DEL-102');
    expect(unchanged.driverId).toBeNull();
    expect(unchanged.status).toBe('pending');
  });

  it('7. Confirmation token cannot be reused', async () => {
    const res = await executeToolCall({
      toolName: 'assignDelivery',
      rawArgs: { deliveryId: 'DEL-102', driverId: 'usr_driver_001' },
      user: admin,
      dataAccess,
      confirmationStore,
    });
    const token = res.proposal.confirmationToken;

    const first = await executeConfirmedProposal({
      token,
      user: admin,
      dataAccess,
      confirmationStore,
    });
    expect(first.ok).toBe(true);
    expect(first.result.driverId).toBe('usr_driver_001');
    expect(first.result.status).toBe('assigned');

    const second = await executeConfirmedProposal({
      token,
      user: admin,
      dataAccess,
      confirmationStore,
    });
    expect(second.ok).toBe(false);
    expect(second.statusCode).toBe(409);
  });

  it('8. Expired confirmation token is rejected', async () => {
    const proposal = confirmationStore.createProposal({
      uid: admin.uid,
      companyId: admin.companyId,
      role: admin.role,
      toolName: 'assignDelivery',
      args: { deliveryId: 'DEL-102', driverId: 'usr_driver_001' },
      summary: 'Expired test',
      ttlMs: -1000, // already expired
    });

    const outcome = await executeConfirmedProposal({
      token: proposal.confirmationToken,
      user: admin,
      dataAccess,
      confirmationStore,
    });
    expect(outcome.ok).toBe(false);
    expect(outcome.statusCode).toBe(410);
  });

  it('9. Permission is rechecked before execution', async () => {
    const proposal = confirmationStore.createProposal({
      uid: admin.uid,
      companyId: admin.companyId,
      role: admin.role,
      toolName: 'assignDelivery',
      args: { deliveryId: 'DEL-102', driverId: 'usr_driver_001' },
      summary: 'Permission recheck test',
    });

    // Simulate user role downgraded before confirmation execution
    const downgradedUser = { ...admin, role: 'customer' };
    await expect(
      executeConfirmedProposal({
        token: proposal.confirmationToken,
        user: downgradedUser,
        dataAccess,
        confirmationStore,
      })
    ).rejects.toThrow(/not authorized/i);
  });

  it('10. Invalid status transitions are rejected', async () => {
    // DEL-104 is already 'delivered'
    await expect(
      executeToolCall({
        toolName: 'updateDeliveryStatus',
        rawArgs: { deliveryId: 'DEL-104', status: 'pending' },
        user: admin,
        dataAccess,
        confirmationStore,
      })
    ).rejects.toThrow(/Invalid status transition/i);
  });

  it('11. Model tool calls cannot bypass validation', async () => {
    let round = 0;
    const mockedProvider = async () => {
      round += 1;
      if (round === 1) {
        // Model tries to call admin-only tool as customer
        return {
          text: '',
          toolCalls: [{ id: 'c1', name: 'getPendingRoleRequests', args: {} }],
        };
      }
      return { text: 'You do not have permission to view pending role requests.', toolCalls: [] };
    };

    const result = await runAgentLoop({
      message: 'Show pending role requests',
      user: customer2,
      dataAccess,
      confirmationStore,
      providerOptions: { customProvider: mockedProvider },
    });

    expect(result.toolResults[0].error.category).toBe('permission_denied');
    expect(result.reply).toContain('permission');
  });

  it('12. Tool results are correctly returned to the agent loop', async () => {
    let round = 0;
    let seenToolMessage = null;
    const mockedProvider = async ({ messages }) => {
      round += 1;
      if (round === 1) {
        return {
          text: '',
          toolCalls: [{ id: 'c1', name: 'getLateDeliveries', args: {} }],
        };
      }
      seenToolMessage = messages.find((m) => m.role === 'tool');
      return {
        text: `Found ${seenToolMessage.content.count} late delivery (DEL-101).`,
        toolCalls: [],
      };
    };

    const result = await runAgentLoop({
      message: "Show today's late deliveries",
      user: admin,
      dataAccess,
      confirmationStore,
      providerOptions: { customProvider: mockedProvider },
    });

    expect(seenToolMessage).toBeTruthy();
    expect(seenToolMessage.toolName).toBe('getLateDeliveries');
    expect(seenToolMessage.content.count).toBe(1);
    expect(seenToolMessage.content.lateDeliveries[0].id).toBe('DEL-101');
    expect(result.reply).toContain('DEL-101');
  });
});
