import { describe, it, expect, vi, beforeEach } from 'vitest';
import { getSuggestionsForRole } from '../suggestions';
import { sendChatMessage, confirmProposal, cancelProposal } from '../chatApi';
import { USER_ROLES } from '../../../constants/roles';

describe('Stage C — AI Assistant Frontend', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns role-scoped suggestions and never exposes admin suggestions to customers', () => {
    const adminSug = getSuggestionsForRole(USER_ROLES.ADMIN);
    const driverSug = getSuggestionsForRole(USER_ROLES.DRIVER);
    const salesmanSug = getSuggestionsForRole(USER_ROLES.SALESMAN);
    const customerSug = getSuggestionsForRole(USER_ROLES.CUSTOMER);

    expect(adminSug.some((s) => /role requests/i.test(s))).toBe(true);
    expect(customerSug.some((s) => /role requests/i.test(s))).toBe(false);
    expect(customerSug.some((s) => /simulate/i.test(s))).toBe(false);
    expect(driverSug.length).toBeGreaterThan(0);
    expect(salesmanSug.length).toBeGreaterThan(0);
  });

  it('sends mock bearer token in mock mode and parses assistant reply', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ reply: 'Here are your deliveries.', toolResults: [], pendingConfirmations: [] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const res = await sendChatMessage({
      message: 'Show my orders',
      history: [],
      user: { uid: 'usr_customer_001', role: 'customer' },
    });

    expect(res.reply).toBe('Here are your deliveries.');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/api\/chat$/);
    expect(init.headers.Authorization).toBe('Bearer mock_usr_customer_001');
  });

  it('handles unavailable backend gracefully with a friendly error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Failed to fetch')));
    await expect(
      sendChatMessage({ message: 'Hello', user: { uid: 'usr_admin_001' } })
    ).rejects.toThrow(/backend is unavailable/i);
  });

  it('calls confirm and cancel endpoints with confirmationToken', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, toolName: 'assignDelivery' }),
    });
    vi.stubGlobal('fetch', fetchMock);

    await confirmProposal({ confirmationToken: 'tok_1234567890', user: { uid: 'usr_admin_001' } });
    expect(fetchMock.mock.calls[0][0]).toMatch(/\/api\/chat\/confirm$/);

    await cancelProposal({ confirmationToken: 'tok_1234567890', user: { uid: 'usr_admin_001' } });
    expect(fetchMock.mock.calls[1][0]).toMatch(/\/api\/chat\/cancel$/);
  });
});
