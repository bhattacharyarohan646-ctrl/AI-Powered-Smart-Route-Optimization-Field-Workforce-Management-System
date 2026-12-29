/**
 * Report Generator.
 *
 * Builds structured reports (daily / weekly / monthly / driver / route /
 * delivery / attendance / performance) and exports them as CSV, JSON, or PDF
 * (browser print-to-PDF). Everything is dependency-free and runs client-side
 * in the mock environment; the same builders map cleanly to a server-side
 * backend later.
 */

import { REPORT_TYPES, REPORT_TYPE_LABELS } from './constants';
import { computeDriverPerformance } from './driverPerformance';

/**
 * Generate a report based on type and context.
 * @param {object} input
 * @param {string} input.type - one of REPORT_TYPES
 * @param {object} input.context - { drivers, routes, deliveries, attendance, perf }
 * @param {object} [options]
 * @returns {object} report
 */
export function generateReport({ type = REPORT_TYPES.DAILY, context = {}, title, period = {} } = {}, options = {}) {
  const builder = BUILDERS[type] || BUILDERS[REPORT_TYPES.DAILY];
  const data = builder(context, options);
  return {
    id: `rep_${type}_${Date.now()}`,
    type,
    typeLabel: REPORT_TYPE_LABELS[type] || REPORT_TYPE_LABELS[REPORT_TYPES.DAILY],
    title: title || `${REPORT_TYPE_LABELS[type] || 'Report'} ${period.label || ''}`.trim(),
    period,
    generatedAt: new Date().toISOString(),
    sections: data.sections,
    summary: data.summary,
    rows: data.rows || [],
    columns: data.columns || [],
  };
}

// ---------------------------------------------------------------- builders --

const dailyBuilder = (ctx) => {
  const perf = (ctx.perf || []);
  const rows = (ctx.deliveries || []).map((d) => ({
    id: d.id,
    order: d.orderId || d.id,
    customer: d.customer || d.customerName || '',
    driver: d.driverName || '',
    status: d.status,
    priority: d.priority,
    eta: d.eta || '',
    amount: d.amount || 0,
  }));
  return {
    columns: ['id', 'order', 'customer', 'driver', 'status', 'priority', 'eta', 'amount'],
    rows,
    sections: ['Deliveries for the day', 'Completed / Pending breakdown'],
    summary: {
      totalDeliveries: rows.length,
      completed: rows.filter((r) => r.status === 'completed' || r.status === 'delivered').length,
      pending: rows.filter((r) => r.status === 'pending').length,
      active: rows.filter((r) => r.status === 'in_progress' || r.status === 'out_for_delivery').length,
    },
  };
};

const weeklyBuilder = (ctx) => {
  const drivers = ctx.drivers || [];
  const deliveries = ctx.deliveries || [];
  return {
    columns: ['driverName', 'deliveries', 'onTimeRate', 'score'],
    rows: drivers.map((d) => {
      const p = computeDriverPerformance(d);
      return { driverName: d.name, deliveries: deliveries.filter((x) => x.driverId === d.id).length, onTimeRate: p.factors.onTimeRate, score: p.score };
    }),
    sections: ['Weekly delivery volume per driver', 'Performance snapshot'],
    summary: {
      drivers: drivers.length,
      totalDeliveries: deliveries.length,
      topDriver: drivers.length ? drivers[0].name : '-',
    },
  };
};

const monthlyBuilder = (ctx) => {
  const deliveries = ctx.deliveries || [];
  const drivers = ctx.drivers || [];
  return {
    columns: ['label', 'value'],
    rows: [
      { label: 'Total Deliveries', value: deliveries.length },
      { label: 'Active Drivers', value: drivers.length },
      { label: 'Completed', value: deliveries.filter((d) => d.status === 'completed' || d.status === 'delivered').length },
      { label: 'Cancelled', value: deliveries.filter((d) => d.status === 'cancelled').length },
    ],
    sections: ['Monthly summary'],
    summary: { totalDeliveries: deliveries.length, activeDrivers: drivers.length },
  };
};

const driverBuilder = (ctx) => {
  const drivers = ctx.drivers || [];
  return {
    columns: ['name', 'score', 'grade', 'onTimeRate', 'rating', 'completed', 'cancelled'],
    rows: drivers.map((d) => {
      const p = computeDriverPerformance(d);
      return {
        name: d.name,
        score: p.score,
        grade: p.grade,
        onTimeRate: p.factors.onTimeRate,
        rating: p.factors.rating,
        completed: p.factors.completedTasks,
        cancelled: p.factors.cancelledTasks,
      };
    }),
    sections: ['Driver performance report'],
    summary: {
      drivers: drivers.length,
      avgScore: drivers.length ? Math.round(drivers.reduce((s, d) => s + computeDriverPerformance(d).score, 0) / drivers.length) : 0,
    },
  };
};

const routeBuilder = (ctx) => {
  const routes = ctx.routes || [];
  return {
    columns: ['code', 'name', 'driverName', 'stops', 'completedStops', 'distance', 'efficiency', 'status'],
    rows: routes.map((r) => ({
      code: r.code,
      name: r.name,
      driverName: r.driver?.name || '',
      stops: r.stops,
      completedStops: r.completedStops,
      distance: r.distance,
      efficiency: r.efficiency,
      status: r.status,
    })),
    sections: ['Route efficiency report'],
    summary: {
      routes: routes.length,
      active: routes.filter((r) => r.status === 'in_progress').length,
      avgEfficiency: routes.length ? Math.round(routes.reduce((s, r) => s + (r.efficiency || 0), 0) / routes.length) : 0,
    },
  };
};

const deliveryBuilder = (ctx) => {
  const deliveries = ctx.deliveries || ctx.routes || [];
  const rows = (deliveries || []).map((d) => ({
    id: d.id || d.code,
    name: d.name || d.customer || d.code,
    status: d.status,
    priority: d.priority,
    driverName: d.driverName || d.driver?.name || '',
    address: d.address || '',
  }));
  return {
    columns: ['id', 'name', 'status', 'priority', 'driverName', 'address'],
    rows,
    sections: ['Delivery status report'],
    summary: {
      total: rows.length,
      delivered: rows.filter((r) => r.status === 'delivered' || r.status === 'completed').length,
      pending: rows.filter((r) => r.status === 'pending').length,
    },
  };
};

const attendanceBuilder = (ctx) => {
  const attendance = ctx.attendance || [];
  return {
    columns: ['driverName', 'date', 'checkIn', 'checkOut', 'status', 'hours'],
    rows: attendance.map((a) => ({
      driverName: a.driverName,
      date: a.date,
      checkIn: a.checkIn,
      checkOut: a.checkOut,
      status: a.status,
      hours: a.hours,
    })),
    sections: ['Attendance report'],
    summary: {
      present: attendance.filter((a) => a.status === 'present').length,
      absent: attendance.filter((a) => a.status === 'absent').length,
      late: attendance.filter((a) => a.status === 'late').length,
    },
  };
};

const performanceBuilder = (ctx) => driverBuilder(ctx);

const BUILDERS = {
  [REPORT_TYPES.DAILY]: dailyBuilder,
  [REPORT_TYPES.WEEKLY]: weeklyBuilder,
  [REPORT_TYPES.MONTHLY]: monthlyBuilder,
  [REPORT_TYPES.DRIVER]: driverBuilder,
  [REPORT_TYPES.ROUTE]: routeBuilder,
  [REPORT_TYPES.DELIVERY]: deliveryBuilder,
  [REPORT_TYPES.ATTENDANCE]: attendanceBuilder,
  [REPORT_TYPES.PERFORMANCE]: performanceBuilder,
};

// ------------------------------------------------------------- export utils --

/**
 * Serialize an array of objects to CSV string.
 * @param {Array<object>} rows
 * @param {Array<string>} [columns]
 * @returns {string}
 */
export function toCSV(rows = [], columns) {
  if (!rows.length) return '';
  const cols = columns || Object.keys(rows[0]);
  const escape = (v) => {
    const s = v === null || v === undefined ? '' : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = cols.map(escape).join(',');
  const body = rows.map((r) => cols.map((c) => escape(r[c])).join(',')).join('\n');
  return `${header}\n${body}`;
}

/**
 * Convert report rows to a plain object (JSON-friendly).
 * @param {object} report
 * @returns {object}
 */
export function toJSON(report) {
  return {
    id: report.id,
    type: report.type,
    typeLabel: report.typeLabel,
    title: report.title,
    period: report.period,
    generatedAt: report.generatedAt,
    summary: report.summary,
    rows: report.rows,
  };
}

/**
 * Download data as a file in the browser.
 * @param {string} content
 * @param {string} filename
 * @param {string} mime
 */
export function downloadFile(content, filename, mime = 'text/plain') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * Export report as CSV (download).
 * @param {object} report
 */
export function exportReportCSV(report) {
  const csv = toCSV(report.rows, report.columns);
  downloadFile(csv, `${report.title.replace(/[^a-z0-9]+/gi, '_')}.csv`, 'text/csv');
  return csv;
}

/**
 * Export report as JSON (download).
 * @param {object} report
 */
export function exportReportJSON(report) {
  const data = JSON.stringify(toJSON(report), null, 2);
  downloadFile(data, `${report.title.replace(/[^a-z0-9]+/gi, '_')}.json`, 'application/json');
  return data;
}

/**
 * Export report as PDF via browser print dialog (dependency-free approach).
 * Opens a print window with a pre-formatted HTML table, letting the user
 * "Save as PDF". This matches enterprise export flows without adding a heavy
 * PDF library.
 * @param {object} report
 */
export function exportReportPDF(report) {
  const win = window.open('', '_blank');
  if (!win) throw new Error('Popup blocked');
  const rows = (report.rows || []).map((r) => {
    const cols = (report.columns || Object.keys(report.rows?.[0] || {})).map((c) => `<td>${escapeHtml(r[c])}</td>`).join('');
    return `<tr>${cols}</tr>`;
  }).join('');
  const headers = (report.columns || Object.keys(report.rows?.[0] || {})).map((c) => `<th>${escapeHtml(prettyColumn(c))}</th>`).join('');
  win.document.write(`<!doctype html><html><head><title>${escapeHtml(report.title)}</title></head><body>
    <h1>${escapeHtml(report.title)}</h1>
    <p>Generated ${new Date(report.generatedAt).toLocaleString()}</p>
    <p>Summary: ${escapeHtml(JSON.stringify(report.summary))}</p>
    <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%">
      <thead><tr>${headers}</tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <script>window.print();</script>
  </body></html>`);
  win.document.close();
}

/**
 * Export report as a native Excel-readable .xls file using the
 * SpreadsheetML (HTML table) format. Opens cleanly in Excel / Numbers / Sheets
 * with styled headers — better than a raw CSV masquerading as .xls.
 * @param {object} report
 */
export function exportReportExcelXLS(report) {
  const rows = (report.rows || []).map((r) => {
    const cols = (report.columns || Object.keys(report.rows?.[0] || {})).map((c) => `<td>${escapeHtml(r[c])}</td>`).join('');
    return `<tr>${cols}</tr>`;
  }).join('');
  const headers = (report.columns || Object.keys(report.rows?.[0] || {})).map((c) => `<th>${escapeHtml(prettyColumn(c))}</th>`).join('');
  const summary = Object.entries(report.summary || {})
    .map(([k, v]) => `<p><b>${escapeHtml(prettyColumn(k))}:</b> ${escapeHtml(v)}</p>`)
    .join('');
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8"><!--[if gte mso 9]><xml><x:ExcelWorkbook><x:ExcelWorksheets><x:ExcelWorksheet><x:Name>Report</x:Name><x:WorksheetOptions><x:DisplayGridlines/></x:WorksheetOptions></x:ExcelWorksheet></x:ExcelWorksheets></x:ExcelWorkbook></xml><![endif]--><style>th{background:#6366f1;color:#fff;font-weight:600}td,th{border:1px solid #e2e8f0;padding:6px 10px;font:11px Calibri}h2{font-family:Calibri}.meta{font-family:Calibri;color:#64748b}</style></head><body>
  <h2>${escapeHtml(report.title)}</h2>
  <div class="meta">Generated: ${new Date(report.generatedAt).toLocaleString()} · ${escapeHtml(report.typeLabel || report.type || '')}</div>
  ${summary}
  <table border="1">${headers ? `<thead><tr>${headers}</tr></thead>` : ''}<tbody>${rows}</tbody></table>
  </body></html>`;
  downloadFile(html, `${report.title.replace(/[^a-z0-9]+/gi, '_')}.xls`, 'application/vnd.ms-excel');
}

function prettyColumn(c) {
  return String(c ?? '')
    .replace(/([A-Z])/g, ' $1')
    .replace(/_/g, ' ')
    .replace(/^./, (m) => m.toUpperCase())
    .trim();
}

/**
 * Unified export dispatcher.
 * @param {object} report
 * @param {string} format - 'csv' | 'json' | 'pdf' | 'excel'
 */
export function exportReport(report, format = 'csv') {
  switch (format) {
    case 'json':
      return exportReportJSON(report);
    case 'pdf':
      return exportReportPDF(report);
    case 'excel':
      return exportReportExcelXLS(report);
    case 'csv':
    default:
      return exportReportCSV(report);
  }
}

function escapeHtml(v) {
  return String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '<', '>': '>', '"': '"' }[c]));
}

export default {
  generateReport,
  toCSV,
  toJSON,
  exportReport,
  exportReportCSV,
  exportReportJSON,
  exportReportPDF,
  exportReportExcelXLS,
};
