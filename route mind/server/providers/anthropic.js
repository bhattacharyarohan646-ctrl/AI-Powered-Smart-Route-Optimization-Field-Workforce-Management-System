/**
 * Anthropic Claude Messages API Provider Adapter (with tool_use).
 */
export async function callAnthropic({ systemPrompt, messages, tools, apiKey, model, timeoutMs = 20000 }) {
  if (!apiKey || apiKey === 'your_llm_api_key_here') {
    const err = new Error('Anthropic API key is not configured.');
    err.category = 'invalid_api_key';
    throw err;
  }

  const resolvedModel = model || 'claude-3-5-sonnet-latest';
  const formattedMessages = messages.map((m) => {
    if (m.role === 'tool') {
      return {
        role: 'user',
        content: [
          {
            type: 'tool_result',
            tool_use_id: m.toolCallId || m.toolName,
            content: JSON.stringify(m.content),
          },
        ],
      };
    }
    if (m.role === 'assistant' && m.toolCalls?.length) {
      return {
        role: 'assistant',
        content: m.toolCalls.map((tc, idx) => ({
          type: 'tool_use',
          id: tc.id || `call_${idx}`,
          name: tc.name,
          input: tc.args || {},
        })),
      };
    }
    return {
      role: m.role === 'assistant' ? 'assistant' : 'user',
      content: String(m.content || ''),
    };
  });

  const body = {
    model: resolvedModel,
    max_tokens: 1024,
    system: systemPrompt,
    messages: formattedMessages,
  };

  if (tools?.length) {
    body.tools = tools.map((t) => ({
      name: t.name,
      description: t.description,
      input_schema: t.parameters,
    }));
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (res.status === 401 || res.status === 403) {
      const err = new Error('Invalid Anthropic API key.');
      err.category = 'invalid_api_key';
      throw err;
    }
    if (res.status === 429) {
      const err = new Error('Anthropic rate limit exceeded.');
      err.category = 'rate_limit';
      throw err;
    }
    if (!res.ok) {
      const err = new Error(`Anthropic provider error (HTTP ${res.status}).`);
      err.category = 'provider_unavailable';
      throw err;
    }

    const data = await res.json();
    const content = data?.content || [];
    const toolCalls = [];
    const textParts = [];

    for (const block of content) {
      if (block.type === 'tool_use') {
        toolCalls.push({
          id: block.id,
          name: block.name,
          args: block.input || {},
        });
      } else if (block.type === 'text') {
        textParts.push(block.text);
      }
    }

    return {
      text: textParts.join('\n').trim(),
      toolCalls,
    };
  } catch (err) {
    if (err.name === 'AbortError') {
      const timeoutErr = new Error('Anthropic request timed out.');
      timeoutErr.category = 'provider_timeout';
      throw timeoutErr;
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
