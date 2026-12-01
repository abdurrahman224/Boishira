// Session Bearer token held strictly in JS memory (never localStorage or sessionStorage)
let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token ? token.trim() : null;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function withAuthHeaders(headersInit?: HeadersInit): Headers {
  const headers = new Headers(headersInit);
  if (inMemoryAuthToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
  }
  return headers;
}

export function authFetch(url: string, init?: RequestInit): Promise<Response> {
  return fetch(url, {
    ...init,
    headers: withAuthHeaders(init?.headers),
  });
}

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

const WARMUP_DELAYS_MS = [450, 800, 1200, 1600, 2000, 2500, 3000, 3500];

export async function apiFetchJson<T extends { error?: string }>(
  url: string,
  init?: RequestInit,
  options?: { retries?: number }
): Promise<T> {
  const maxRetries = options?.retries ?? WARMUP_DELAYS_MS.length;
  let lastError: Error = new Error(`Request failed (${url}).`);

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    if (init?.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const delayMs = WARMUP_DELAYS_MS[Math.min(attempt, WARMUP_DELAYS_MS.length - 1)];

    try {
      const res = await authFetch(url, init);
      const parsed = await parseSafeJson<T>(res);

      if (res.ok && parsed.isJson && parsed.data) {
        return parsed.data;
      }

      if (res.ok && !parsed.isJson) {
        lastError = new Error(`Unexpected response from server (HTTP ${res.status}).`);
        if (attempt < maxRetries) {
          await new Promise((r) => setTimeout(r, delayMs));
          continue;
        }
        throw lastError;
      }

      const apiMessage = parsed.data?.error;
      const isProxyWarmupError =
        !parsed.isJson && (res.status === 404 || res.status === 502 || res.status === 503 || res.status === 504);

      if (isProxyWarmupError && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }

      if (apiMessage) {
        throw new Error(apiMessage);
      }

      const fallbackMsg =
        res.status === 404
          ? 'Server is waking up or endpoint could not be reached (HTTP 404). Please try again in a moment.'
          : `Server returned HTTP ${res.status}.`;
      throw new Error(fallbackMsg);
    } catch (err) {
      if (isAbortError(err)) throw err;
      lastError = err instanceof Error ? err : new Error('Network request failed.');
      const retryableNetwork = err instanceof TypeError;
      if (retryableNetwork && attempt < maxRetries) {
        await new Promise((r) => setTimeout(r, delayMs));
        continue;
      }
      throw lastError;
    }
  }

  throw lastError;
}
