export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export function getGeminiConfiguration() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  return {
    apiKey,
    model: process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
    configured: Boolean(apiKey && !apiKey.includes('your-gemini-api-key') && apiKey.length > 10)
  };
}

function sanitizeProviderMessage(message, apiKey) {
  if (typeof message !== 'string' || !message.trim()) return 'provider returned no error message';
  return message
    .replaceAll(apiKey || '\u0000', '[redacted]')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[redacted]')
    .replace(/[A-Za-z0-9+/]{80,}={0,2}/g, '[redacted]')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .slice(0, 300);
}

export async function generateGeminiContent(payload, { timeoutMs = 15000 } = {}) {
  const { apiKey, model, configured } = getGeminiConfiguration();
  if (!configured) {
    const error = new Error('Gemini is not configured.');
    error.code = 'GEMINI_NOT_CONFIGURED';
    throw error;
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(timeoutMs)
  });

  const responseText = await response.text();
  let responseData;
  try {
    responseData = responseText ? JSON.parse(responseText) : {};
  } catch {
    responseData = {};
  }

  if (!response.ok) {
    const error = new Error('Gemini request failed.');
    error.httpStatus = response.status;
    error.providerMessage = sanitizeProviderMessage(responseData?.error?.message, apiKey);
    throw error;
  }

  if (!responseData || typeof responseData !== 'object') {
    throw new Error('Gemini returned an invalid response.');
  }
  return responseData;
}
