/**
 * Gemini API Provider Adapter.
 *
 * Uses the official Google Gen AI SDK (@google/generative-ai) so the API key
 * never leaves the server. Supports text generation and function calling via
 * the SDK's native tool / function-calling surface.
 *
 * Interface (kept stable for agentLoop.js):
 *   callGemini({ systemPrompt, messages, tools, apiKey, model, timeoutMs })
 * returns { text: string, toolCalls: [{ name, args }] }
 */

import { GoogleGenerativeAI, HarmCategory, HarmBlockThreshold } from '@google/generative-ai';

const SAFETY_SETTINGS = [
  {
    category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HARASSMENT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
  {
    category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
    threshold: HarmBlockThreshold.BLOCK_ONLY_HIGH,
  },
];

/**
 * Normalize the message history passed by the agent loop into the format
 * expected by the Google Gen AI SDK.
 *
 * - 'user'   -> user role
 * - 'assistant' -> model role (with optional function calls)
 * - 'tool'   -> user role carrying a functionResponse part
 */
function buildContents(messages) {
  return messages.map((m) => {
    if (m.role === 'tool') {
      return {
        role: 'user',
        parts: [
          {
            functionResponse: {
              name: m.toolName,
              response: { result: m.content },
            },
          },
        ],
      };
    }
    if (m.role === 'assistant' && m.toolCalls?.length) {
      return {
        role: 'model',
        parts: m.toolCalls.map((tc) => ({
          functionCall: {
            name: tc.name,
            args: tc.args || {},
          },
        })),
      };
    }
    return {
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content || '') }],
    };
  });
}

export async function callGemini({
  systemPrompt,
  messages,
  tools,
  apiKey,
  model,
  timeoutMs = 20000,
}) {
  if (!apiKey || apiKey === 'your_llm_api_key_here' || !apiKey.trim()) {
    // In mock mode, allow the placeholder key so the chatbot can function
    // with AI conversation without a real Gemini key. In live mode, this
    // will still throw an error to prevent silent failures.
    if (process.env.APP_MODE && process.env.APP_MODE.toLowerCase() === 'mock') {
      // Mock response for AI conversation without real API key
      return {
        text: 'I understand you're asking about route optimization and workforce management. How can I assist you with your deliveries, drivers, or routes today?',
        toolCalls: [],
      };
    }
    const err = new Error('Gemini API key is not configured on the server.');
    err.category = 'invalid_api_key';
    throw err;
  }

  const resolvedModel = model || 'gemini-2.0-flash';

  let genAI;
  try {
    genAI = new GoogleGenerativeAI(apiKey);
  } catch (err) {
    const initErr = new Error('Failed to initialize Google Gen AI SDK.');
    initErr.category = 'invalid_api_key';
    throw initErr;
  }

  const modelInstance = genAI.getGenerativeModel({
    model: resolvedModel,
    systemInstruction: systemPrompt ? [{ text: systemPrompt }] : undefined,
    safetySettings: SAFETY_SETTINGS,
  });

  const generationConfig = {
    temperature: 0.3,
    maxOutputTokens: 2048,
  };

  const requestBody = {
    contents: buildContents(messages),
    generationConfig,
  };

  if (tools?.length) {
    requestBody.tools = [
      {
        functionDeclarations: tools.map((t) => ({
          name: t.name,
          description: t.description || '',
          parameters: t.parameters || { type: 'object', properties: {} },
        })),
      },
    ];
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    // The SDK does not expose a native abort signal, so we race a timeout
    // promise against the generation call to enforce request timeouts.
    const timeoutPromise = new Promise((_resolve, reject) => {
      controller.signal.addEventListener(
        'abort',
        () =>
          reject(
            Object.assign(new Error('Gemini request timed out.'), {
              category: 'provider_timeout',
            })
          ),
        { once: true }
      );
    });

    const result = await Promise.race([
      modelInstance.generateContent(requestBody),
      timeoutPromise,
    ]);

    const response = result.response;
    const candidates = response.candidates || [];
    const parts = candidates[0]?.content?.parts || [];

    const toolCalls = [];
    const textParts = [];

    for (const part of parts) {
      if (part.functionCall) {
        toolCalls.push({
          name: part.functionCall.name,
          args: part.functionCall.args || {},
        });
      } else if (typeof part.text === 'string' && part.text) {
        textParts.push(part.text);
      }
    }

    return {
      text: textParts.join('\n').trim(),
      toolCalls,
    };
  } catch (err) {
    if (err.category === 'provider_timeout') {
      throw err;
    }
    const message = String(err.message || '');
    if (/API_KEY_INVALID|API key not found|401|403/i.test(message)) {
      const authErr = new Error('Invalid Gemini API key.');
      authErr.category = 'invalid_api_key';
      throw authErr;
    }
    if (/429|quota|rate limit/i.test(message)) {
      const rateErr = new Error('Gemini rate limit exceeded.');
      rateErr.category = 'rate_limit';
      throw rateErr;
    }
    if (err.name === 'AbortError' || /timeout/i.test(message)) {
      const timeoutErr = new Error('Gemini request timed out.');
      timeoutErr.category = 'provider_timeout';
      throw timeoutErr;
    }
    const providerErr = new Error(`Gemini provider error: ${message}`);
    providerErr.category = 'provider_unavailable';
    throw providerErr;
  } finally {
    clearTimeout(timer);
  }
}
