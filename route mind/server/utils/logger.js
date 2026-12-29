const REDACTED_KEYS = new Set([
  'password',
  'token',
  'idtoken',
  'apikey',
  'api_key',
  'authorization',
  'secret',
  'serviceaccount',
  'firebase_service_account',
  'llm_api_key',
]);

function redact(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) return obj.map(redact);
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    if (REDACTED_KEYS.has(k.toLowerCase())) {
      out[k] = '[REDACTED]';
    } else if (v && typeof v === 'object') {
      out[k] = redact(v);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function logAudit(event, payload = {}) {
  const entry = {
    ts: new Date().toISOString(),
    event,
    ...redact(payload),
  };
  // eslint-disable-next-line no-console
  console.log(JSON.stringify(entry));
}

export function logError(event, error, payload = {}) {
  const entry = {
    ts: new Date().toISOString(),
    level: 'error',
    event,
    errorCategory: error?.category || error?.code || 'internal_error',
    message: error?.message || 'Unknown error',
    ...redact(payload),
  };
  // eslint-disable-next-line no-console
  console.error(JSON.stringify(entry));
}
