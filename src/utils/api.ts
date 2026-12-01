export interface SafeJsonResult<T> {
  ok: boolean;
  status: number;
  data: T | null;
  isJson: boolean;
  rawText: string;
}

export async function parseSafeJson<T>(res: Response): Promise<SafeJsonResult<T>> {
  const rawText = await res.text();
  if (!rawText) {
    return { ok: res.ok, status: res.status, data: null, isJson: false, rawText: '' };
  }
  try {
    const parsed = JSON.parse(rawText) as T;
    return { ok: res.ok, status: res.status, data: parsed, isJson: true, rawText };
  } catch {
    return { ok: res.ok, status: res.status, data: null, isJson: false, rawText };
  }
}

function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === 'AbortError';
}

export async function apiFetchJson<T extends { error?: string }>(
  url: string,
  init?: RequestInit,
  options?: { retries?: number }
): Promise<T> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const maxRetries = options?.retries ?? (method === 'GET' ? 3 : 2);
  let lastError: Error = new Error(`Request failed (${url}).`);

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (init?.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    try {
      const res = await fetch(url, init);
      const parsed = await parseSafeJson<T>(res);

      if (res.ok && parsed.isJson && parsed.data) {
        return parsed.data;
      }

      if (res.ok && !parsed.isJson) {
        // Empty 200/204 or unexpected HTML/text on an API call
        lastError = new Error(`Unexpected response from server (HTTP ${res.status}).`);
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
          continue;
        }
        throw lastError;
      }

      const apiMessage = parsed.data?.error;
      const isProxyWarmupError =
        !parsed.isJson && (res.status === 404 || res.status === 502 || res.status === 503 || res.status === 504);

      if (isProxyWarmupError && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        continue;
      }

      if (apiMessage) {
        throw new Error(apiMessage);
      }

      const fallbackMsg =
        res.status === 404
          ? 'Server API is starting up or endpoint was not found (HTTP 404). Please try again.'
          : `Server returned HTTP ${res.status}.`;
      throw new Error(fallbackMsg);
    } catch (err) {
      if (isAbortError(err)) throw err;
      lastError = err instanceof Error ? err : new Error('Network request failed.');
      // Only retry network errors or proxy warmup errors
      const retryableNetwork = err instanceof TypeError;
      if (retryableNetwork && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError;
}
