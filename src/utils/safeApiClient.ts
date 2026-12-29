/**
 * Shared safe HTTP client for Avatar / Astra API requests.
 * Never assumes a response is JSON: inspects HTTP status, Content-Type,
 * and raw text before parsing, applies timeouts + controlled retries, and
 * turns HTML/proxy/auth/malformed responses into clear student-safe messages.
 */

export type SafeApiErrorKind =
  | 'auth'
  | 'permission'
  | 'routing'
  | 'hosting'
  | 'server'
  | 'rate_limit'
  | 'model_unavailable'
  | 'timeout'
  | 'network'
  | 'malformed_json'
  | 'validation'
  | 'unknown';

export interface SafeApiResult<T = unknown> {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
  errorKind?: SafeApiErrorKind;
  contentType: string;
  attempts: number;
}

export interface SafeApiOptions {
  timeoutMs?: number;
  /** Max retries ONLY on transient network/502/503/504/429 responses (default 1). */
  maxRetries?: number;
  /** Base backoff delay in ms (default 600). */
  retryBaseDelayMs?: number;
  /** Custom context label shown in friendly messages (e.g. "Astra tutor"). */
  serviceLabel?: string;
  /** Optional custom fetch implementation for unit testing. */
  fetchImpl?: typeof fetch;
  /** Optional sleep implementation for unit testing. */
  sleepImpl?: (ms: number) => Promise<void>;
}

const DEFAULT_TIMEOUT_MS = 120_000;
const DEFAULT_MAX_RETRIES = 1;
const DEFAULT_RETRY_BASE_MS = 600;

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function redactSensitiveDetails(text: string): string {
  return text
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[redacted-key]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [redacted]')
    .replace(/sk-[A-Za-z0-9_-]{16,}/g, '[redacted-key]');
}

function looksLikeHtml(body: string, contentType: string): boolean {
  const ct = contentType.toLowerCase();
  if (ct.includes('text/html') || ct.includes('application/xhtml')) return true;
  const trimmed = body.trimStart().slice(0, 256).toLowerCase();
  return (
    trimmed.startsWith('<!doctype html') ||
    trimmed.startsWith('<html') ||
    trimmed.startsWith('<head') ||
    trimmed.startsWith('<body') ||
    /^<[!a-z][^>]*>/.test(trimmed) && (trimmed.includes('<html') || trimmed.includes('<title') || trimmed.includes('<body'))
  );
}

function looksLikeJsonContentType(contentType: string): boolean {
  const ct = contentType.toLowerCase();
  return ct.includes('application/json') || ct.includes('+json');
}

function classifyHtmlError(
  status: number,
  body: string,
  url: string,
  serviceLabel: string
): { errorKind: SafeApiErrorKind; message: string } {
  const lower = body.slice(0, 4000).toLowerCase();
  const statusNote = status ? ` (HTTP ${status})` : '';

  // 1. Authentication / login / SSO interstitial HTML
  if (
    status === 401 ||
    status === 403 ||
    /sign in|log in|login|authenticate|accounts\.google\.com|unauthorized|access denied|forbidden|oauth/.test(
      lower
    )
  ) {
    return {
      errorKind: status === 403 ? 'permission' : 'auth',
      message: `${serviceLabel} could not access the server because an authentication or access-control page was returned${statusNote}. Please refresh the app and confirm you are signed in with access to this workspace.`,
    };
  }

  // 2. Hosting / reverse proxy / gateway errors
  if (
    status === 502 ||
    status === 503 ||
    status === 504 ||
    /bad gateway|gateway timeout|service unavailable|error 502|error 503|error 504|cloudflare|upstream|could not connect/.test(
      lower
    )
  ) {
    return {
      errorKind: 'hosting',
      message: `The hosting gateway could not reach ${serviceLabel}${statusNote}. The backend may be restarting or busy handling a request. Please wait a few seconds and try again.`,
    };
  }

  // 3. Routing / SPA fallback HTML (e.g., index.html served for /api/*)
  if (
    status === 404 ||
    /<div[^>]+id=["']root["']|<script[^>]+type=["']module["']|cannot (get|post|put|delete) \/api/i.test(
      lower
    )
  ) {
    return {
      errorKind: 'routing',
      message: `${serviceLabel} received a web page instead of an API response${statusNote} for ${url}. This usually means the API route is missing or the hosting server is serving the frontend instead of the backend.`,
    };
  }

  // 4. Generic server error HTML
  if (status >= 500) {
    return {
      errorKind: 'server',
      message: `${serviceLabel} encountered a server error that returned an HTML error page${statusNote}. Please try again in a moment.`,
    };
  }

  return {
    errorKind: 'routing',
    message: `${serviceLabel} returned an unexpected HTML page instead of JSON data${statusNote}. Please verify the backend service is running and try again.`,
  };
}

function classifyHttpJsonError(
  status: number,
  serverMsg: string | undefined,
  serviceLabel: string
): { errorKind: SafeApiErrorKind; message: string } {
  const safeMsg = serverMsg ? redactSensitiveDetails(serverMsg.trim()) : '';

  if (status === 401 || /api_key_invalid|invalid api key/i.test(safeMsg)) {
    return {
      errorKind: 'auth',
      message:
        safeMsg ||
        `${serviceLabel} authentication failed (HTTP ${status}). Please check the server AI API key configuration.`,
    };
  }
  if (status === 403 || /permission_denied/i.test(safeMsg)) {
    return {
      errorKind: 'permission',
      message:
        safeMsg ||
        `${serviceLabel} access was denied (HTTP 403). Please verify API key permissions and project access.`,
    };
  }
  if (status === 404 || /model.*not found|unavailable model/i.test(safeMsg)) {
    return {
      errorKind: 'model_unavailable',
      message:
        safeMsg ||
        `${serviceLabel} endpoint or AI model was not found (HTTP 404). Please check the route and model configuration.`,
    };
  }
  if (status === 429 || /resource_exhausted|rate limit|quota/i.test(safeMsg)) {
    return {
      errorKind: 'rate_limit',
      message:
        safeMsg ||
        `${serviceLabel} is temporarily rate-limited (HTTP 429). Please wait a moment and retry.`,
    };
  }
  if (status === 504 || /timed out|timeout/i.test(safeMsg)) {
    return {
      errorKind: 'timeout',
      message:
        safeMsg ||
        `${serviceLabel} hit a server response timeout (HTTP 504). Your selected mode was preserved — tap Retry to try again.`,
    };
  }
  if (status === 502 || status === 503 || /high demand|unavailable/i.test(safeMsg)) {
    return {
      errorKind: 'hosting',
      message:
        safeMsg ||
        `${serviceLabel} is temporarily unavailable (HTTP ${status}). Please retry in a few seconds.`,
    };
  }
  if (status >= 400 && status < 500) {
    return {
      errorKind: 'validation',
      message: safeMsg || `${serviceLabel} could not process that request (HTTP ${status}).`,
    };
  }
  return {
    errorKind: 'server',
    message: safeMsg || `${serviceLabel} encountered a server error (HTTP ${status}).`,
  };
}

function isRetryableStatus(status: number): boolean {
  return status === 429 || status === 502 || status === 503 || status === 504;
}

export async function safeFetchJson<T = Record<string, unknown>>(
  url: string,
  init: RequestInit = {},
  options: SafeApiOptions = {}
): Promise<SafeApiResult<T>> {
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxRetries = Math.max(0, Math.min(2, options.maxRetries ?? DEFAULT_MAX_RETRIES));
  const retryBaseDelayMs = options.retryBaseDelayMs ?? DEFAULT_RETRY_BASE_MS;
  const serviceLabel = options.serviceLabel ?? 'Astra';
  const fetchFn = options.fetchImpl ?? fetch;
  const sleepFn = options.sleepImpl ?? defaultSleep;

  let attempts = 0;

  while (attempts <= maxRetries) {
    attempts += 1;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const resp = await fetchFn(url, {
        ...init,
        signal: init.signal ?? controller.signal,
      });

      const contentType = resp.headers?.get?.('content-type') ?? '';
      let rawText = '';
      try {
        rawText = await resp.text();
      } catch {
        clearTimeout(timer);
        return {
          ok: false,
          status: resp.status,
          data: null,
          error: `${serviceLabel} could not read the server response body (HTTP ${resp.status}). Please try again.`,
          errorKind: 'network',
          contentType,
          attempts,
        };
      }

      clearTimeout(timer);

      // HTML interception check BEFORE any JSON parsing
      if (looksLikeHtml(rawText, contentType)) {
        const htmlDiag = classifyHtmlError(resp.status, rawText, url, serviceLabel);
        if (attempts <= maxRetries && htmlDiag.errorKind === 'hosting' && isRetryableStatus(resp.status)) {
          await sleepFn(retryBaseDelayMs * Math.pow(2, attempts - 1));
          continue;
        }
        return {
          ok: false,
          status: resp.status,
          data: null,
          error: htmlDiag.message,
          errorKind: htmlDiag.errorKind,
          contentType,
          attempts,
        };
      }

      // Empty body handling
      if (!rawText.trim()) {
        if (resp.ok) {
          return {
            ok: true,
            status: resp.status,
            data: null,
            error: null,
            contentType,
            attempts,
          };
        }
        const emptyDiag = classifyHttpJsonError(resp.status, undefined, serviceLabel);
        if (attempts <= maxRetries && isRetryableStatus(resp.status)) {
          await sleepFn(retryBaseDelayMs * Math.pow(2, attempts - 1));
          continue;
        }
        return {
          ok: false,
          status: resp.status,
          data: null,
          error: emptyDiag.message,
          errorKind: emptyDiag.errorKind,
          contentType,
          attempts,
        };
      }

      // Only parse as JSON when Content-Type is JSON or body starts like JSON
      const trimmed = rawText.trimStart();
      const canAttemptJsonParse =
        looksLikeJsonContentType(contentType) ||
        trimmed.startsWith('{') ||
        trimmed.startsWith('[');

      if (!canAttemptJsonParse) {
        const plainDiag = classifyHttpJsonError(
          resp.status || 500,
          resp.ok
            ? `${serviceLabel} received an unexpected non-JSON response (${contentType || 'unknown format'}).`
            : rawText.slice(0, 220),
          serviceLabel
        );
        return {
          ok: false,
          status: resp.status,
          data: null,
          error: plainDiag.message,
          errorKind: resp.ok ? 'malformed_json' : plainDiag.errorKind,
          contentType,
          attempts,
        };
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        return {
          ok: false,
          status: resp.status,
          data: null,
          error: `${serviceLabel} received an incomplete or malformed data response from the server (HTTP ${resp.status}). Please try again.`,
          errorKind: 'malformed_json',
          contentType,
          attempts,
        };
      }

      if (!resp.ok) {
        const serverErr =
          parsed && typeof parsed === 'object' && 'error' in parsed
            ? String((parsed as { error?: unknown }).error ?? '')
            : undefined;
        const diag = classifyHttpJsonError(resp.status, serverErr, serviceLabel);

        // Retry transient 429/502/503/504 ONLY within controlled cap
        if (attempts <= maxRetries && isRetryableStatus(resp.status)) {
          await sleepFn(retryBaseDelayMs * Math.pow(2, attempts - 1));
          continue;
        }
        return {
          ok: false,
          status: resp.status,
          data: (parsed as T) ?? null,
          error: diag.message,
          errorKind: diag.errorKind,
          contentType,
          attempts,
        };
      }

      return {
        ok: true,
        status: resp.status,
        data: parsed as T,
        error: null,
        contentType,
        attempts,
      };
    } catch (err) {
      clearTimeout(timer);
      const isAbort =
        err instanceof Error &&
        (err.name === 'AbortError' || /abort|timed?\s*out/i.test(err.message));

      if (isAbort) {
        return {
          ok: false,
          status: 504,
          data: null,
          error: `${serviceLabel} waited ${Math.round(timeoutMs / 1000)}s without finishing the response. Your selected mode was preserved — tap Retry to resend.`,
          errorKind: 'timeout',
          contentType: '',
          attempts,
        };
      }

      if (attempts <= maxRetries) {
        await sleepFn(retryBaseDelayMs * Math.pow(2, attempts - 1));
        continue;
      }

      return {
        ok: false,
        status: 0,
        data: null,
        error: `Could not connect to ${serviceLabel}. Please check your internet connection or verify the server is running, then try again.`,
        errorKind: 'network',
        contentType: '',
        attempts,
      };
    }
  }

  return {
    ok: false,
    status: 0,
    data: null,
    error: `${serviceLabel} could not complete the request after multiple attempts. Please wait a moment and try again.`,
    errorKind: 'unknown',
    contentType: '',
    attempts,
  };
}
