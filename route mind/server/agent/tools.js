import { z } from 'zod';

export const TOOL_SCHEMAS = {
  // List deliveries for a company/role
  listDeliveries: z.object({
    companyId: z.string(),
  }),
  // Get delivery by ID
  getDeliveryById: z.object({
    deliveryId: z.string(),
  }),
  // Update delivery status
  updateDeliveryStatus: z.object({
    deliveryId: z.string(),
    status: z.string(),
  }),
  // List drivers for a company
  listDrivers: z.object({
    companyId: z.string(),
  }),
  // Get driver by ID
  getDriverById: z.object({
    driverId: z.string(),
  }),
  // Get dashboard statistics
  getDashboardStatistics: z.object({
    companyId: z.string(),
  }),
  // Get daily delivery report
  getDailyDeliveryReport: z.object({
    companyId: z.string(),
    dateString: z.string().optional(),
  }),
  // Get depot location
  getDepot: z.object({}),
};

export function getAllowedToolDeclarations(role) {
  const baseTools = [
    {
      name: 'listDeliveries',
      description: 'List deliveries for a company, filtered by role permissions',
      parameters: TOOL_SCHEMAS.listDeliveries.shape,
    },
    {
      name: 'getDashboardStatistics',
      description: 'Get dashboard statistics for a company',
      parameters: TOOL_SCHEMAS.getDashboardStatistics.shape,
    },
  ];

  // Driver-specific tools
  if (role === 'driver') {
    return [
      ...baseTools,
      {
        name: 'getDriverById',
        description: 'Get driver details by ID',
        parameters: TOOL_SCHEMAS.getDriverById.shape,
      },
      {
        name: 'getDepot',
        description: 'Get depot location',
        parameters: TOOL_SCHEMAS.getDepot.shape,
      },
    ];
  }

  // Customer-specific tools
  if (role === 'customer') {
    return [
      ...baseTools,
      {
        name: 'getDepot',
        description: 'Get depot location',
        parameters: TOOL_SCHEMAS.getDepot.shape,
      },
    ];
  }

  // Admin/Salesman tools - listDeliveries and getDashboardStatistics
  return baseTools;
}

export async function executeToolCall({ toolName, rawArgs, user, dataAccess, confirmationStore }) {
  const { companyId } = user || {};

  try {
    switch (toolName) {
      case 'listDeliveries': {
        if (!companyId) {
          return { error: 'Missing companyId', requiresConfirmation: false };
        }
        const deliveries = await dataAccess.listDeliveries(companyId);
        return { ok: true, deliveries };
      }

      case 'getDashboardStatistics': {
        if (!companyId) {
          return { error: 'Missing companyId', requiresConfirmation: false };
        }
        const stats = await dataAccess.getDashboardStatistics(companyId);
        return { ok: true, statistics: stats };
      }

      case 'getDriverById': {
        if (!companyId || !rawArgs.driverId) {
          return { error: 'Missing driverId', requiresConfirmation: false };
        }
        const driver = await dataAccess.getDriverById(rawArgs.driverId);
        return { ok: true, driver };
      }

      case 'getDepot': {
        const depot = dataAccess.getDepot();
        return { ok: true, depot };
      }

      case 'getDailyDeliveryReport': {
        if (!companyId) {
          return { error: 'Missing companyId', requiresConfirmation: false };
        }
        const report = await dataAccess.getDailyDeliveryReport(companyId, rawArgs.dateString);
        return { ok: true, report };
      }

      default:
        return { error: `Unknown tool: ${toolName}`, requiresConfirmation: false };
    }
  } catch (err) {
    console.error(`Tool execution error: ${toolName}`, err);
    return { error: err.message || 'Tool execution failed', requiresConfirmation: false };
  }
}