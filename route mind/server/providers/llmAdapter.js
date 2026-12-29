import { callGemini } from './gemini.js';
import { callAnthropic } from './anthropic.js';

/**
 * Provider adapter: switching between Gemini and Anthropic requires changing only LLM_PROVIDER.
 */
export async function generateWithProvider(payload, options = {}) {
  if (typeof options.customProvider === 'function') {
    return options.customProvider(payload);
  }

  const provider = (options.provider || process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  const apiKey = options.apiKey || process.env.LLM_API_KEY;
  const model = options.model || process.env.LLM_MODEL;
  const timeoutMs = Number(options.timeoutMs || process.env.LLM_TIMEOUT_MS || 20000);

  if (provider === 'anthropic') {
    return callAnthropic({ ...payload, apiKey, model, timeoutMs });
  }
  if (provider === 'gemini') {
    return callGemini({ ...payload, apiKey, model, timeoutMs });
  }

  const err = new Error(`Unsupported LLM_PROVIDER: ${provider}`);
  err.category = 'invalid_provider';
  throw err;
}
