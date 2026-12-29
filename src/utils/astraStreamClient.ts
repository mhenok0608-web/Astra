import type { AstraDepthMode, AstraMentorReply } from '../types/astraMentor';

export interface AstraStreamCompletePayload extends AstraMentorReply {
  conversationId?: string;
  conversationTitle?: string;
  assistantMessageId?: string;
  attachments?: unknown;
}

export interface AstraStreamCallbacks {
  onStatus?: (status: { message: string; depthMode?: AstraDepthMode; label?: string }) => void;
  onDelta?: (deltaText: string, accumulatedText: string) => void;
  onComplete?: (payload: AstraStreamCompletePayload) => void;
  onError?: (err: { status: number; message: string; retryable: boolean; partialReceived: boolean }) => void;
}

export interface AstraStreamOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Retry transient failures ONLY before any text delta has been received. */
  maxRetriesBeforeFirstToken?: number;
}

const DEFAULT_STREAM_TIMEOUT_MS = 300_000; // 5 minutes maximum

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseSseBlock(block: string): { event: string; data: string } | null {
  const lines = block.split(/\r?\n/);
  let eventName = 'message';
  const dataLines: string[] = [];

  for (const line of lines) {
    if (!line || line.startsWith(':')) continue;
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trimStart());
    }
  }

  if (dataLines.length === 0) return null;
  return { event: eventName, data: dataLines.join('\n') };
}

function redactSecrets(raw: string): string {
  return raw
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[redacted-key]')
    .replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [redacted]')
    .replace(/sk-[A-Za-z0-9_-]{16,}/g, '[redacted-key]');
}

/**
 * Streams an Astra Tutor response over Server-Sent Events (/api/astra/mentor/stream).
 * - Preserves multi-byte UTF-8 characters (Chinese Hanzi, Pinyin, German ä/ö/ü/ß) across chunk boundaries.
 * - Allows up to 5 minutes (300,000 ms) so rich/multi-part educational lessons are never cut off early.
 * - Never auto-switches or downgrades the selected FAST / MEDIUM / DEEP mode.
 * - Never retries after visible text has already arrived (prevents duplicate paragraphs).
 */
export async function streamAstraMentorRequest(
  body: Record<string, unknown> | FormData,
  callbacks: AstraStreamCallbacks,
  options: AstraStreamOptions = {}
): Promise<void> {
  const timeoutMs = Math.min(300_000, Math.max(15_000, options.timeoutMs ?? DEFAULT_STREAM_TIMEOUT_MS));
  const maxRetries = Math.max(0, Math.min(1, options.maxRetriesBeforeFirstToken ?? 1));
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  let attempts = 0;
  let emittedAnyDelta = false;
  let accumulatedText = '';

  while (attempts <= maxRetries) {
    attempts += 1;
    const controller = new AbortController();
    let timedOut = false;

    const onExternalAbort = () => controller.abort();
    if (options.signal) {
      if (options.signal.aborted) {
        return;
      }
      options.signal.addEventListener('abort', onExternalAbort, { once: true });
    }

    const timeoutTimer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    try {
      const response = await fetch('/api/astra/mentor/stream', {
        method: 'POST',
        headers: isFormData
          ? { Accept: 'text/event-stream' }
          : {
              'Content-Type': 'application/json',
              Accept: 'text/event-stream',
            },
        body: isFormData ? body : JSON.stringify(body),
        signal: controller.signal,
      });

      const contentType = (response.headers.get('content-type') || '').toLowerCase();

      // Handle non-streaming HTTP errors returned before SSE headers were flushed
      if (!response.ok || !contentType.includes('text/event-stream')) {
        let errorMessage = `Astra encountered an unexpected response (HTTP ${response.status}).`;
        try {
          const text = await response.text();
          if (contentType.includes('application/json') || text.trim().startsWith('{')) {
            const parsed = JSON.parse(text) as { error?: string };
            if (parsed?.error) errorMessage = redactSecrets(String(parsed.error));
          } else if (/<!doctype html|<html/i.test(text)) {
            errorMessage =
              response.status === 502 || response.status === 503 || response.status === 504
                ? `The hosting server is temporarily busy (HTTP ${response.status}). Your selected mode was preserved — tap Retry in a moment.`
                : `Astra received a web page instead of a tutor stream (HTTP ${response.status}). Please refresh or try again.`;
          } else if (text.trim()) {
            errorMessage = redactSecrets(text.trim().slice(0, 260));
          }
        } catch {
          // Keep default status-based message
        }

        const retryable =
          response.status === 429 ||
          response.status === 502 ||
          response.status === 503 ||
          response.status === 504;

        if (retryable && !emittedAnyDelta && attempts <= maxRetries) {
          callbacks.onStatus?.({
            message: response.status === 429
              ? 'Cooling down briefly before retrying...'
              : 'Reconnecting to Astra...',
          });
          await defaultSleep(response.status === 429 ? 2000 : 750 * attempts);
          continue;
        }

        callbacks.onError?.({
          status: response.status,
          message: errorMessage,
          retryable,
          partialReceived: emittedAnyDelta,
        });
        return;
      }

      if (!response.body) {
        callbacks.onError?.({
          status: 502,
          message: 'Your browser did not receive a readable response stream. Tap Retry to try again.',
          retryable: true,
          partialReceived: false,
        });
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let receivedComplete = false;
      let receivedError = false;

      const processBlock = (rawBlock: string) => {
        const parsed = parseSseBlock(rawBlock);
        if (!parsed) return;

        let payload: unknown = null;
        try {
          payload = JSON.parse(parsed.data);
        } catch {
          return;
        }

        if (parsed.event === 'status') {
          const p = payload as { message?: string; depthMode?: AstraDepthMode; label?: string };
          if (p?.message && !emittedAnyDelta) {
            callbacks.onStatus?.({
              message: p.message,
              depthMode: p.depthMode,
              label: p.label,
            });
          }
        } else if (parsed.event === 'delta') {
          const p = payload as { text?: string };
          if (typeof p?.text === 'string' && p.text.length > 0) {
            emittedAnyDelta = true;
            accumulatedText += p.text;
            callbacks.onDelta?.(p.text, accumulatedText);
          }
        } else if (parsed.event === 'complete') {
          receivedComplete = true;
          const p = payload as AstraStreamCompletePayload;
          const finalText = p.replyText || accumulatedText;
          accumulatedText = finalText;
          callbacks.onComplete?.({ ...p, replyText: finalText });
        } else if (parsed.event === 'error') {
          receivedError = true;
          const p = payload as {
            status?: number;
            error?: string;
            retryable?: boolean;
            partialReceived?: boolean;
          };
          callbacks.onError?.({
            status: p.status ?? 500,
            message: redactSecrets(
              p.error || 'Astra could not finish this response. Your selected mode was preserved — tap Retry to continue.'
            ),
            retryable: p.retryable ?? true,
            partialReceived: Boolean(p.partialReceived || emittedAnyDelta),
          });
        }
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        // stream: true preserves multi-byte UTF-8 characters split across network packets!
        buffer += decoder.decode(value, { stream: true });

        let boundaryIdx = buffer.search(/\r?\n\r?\n/);
        while (boundaryIdx !== -1) {
          const match = buffer.slice(boundaryIdx).match(/^\r?\n\r?\n/);
          const sepLen = match ? match[0].length : 2;
          const rawBlock = buffer.slice(0, boundaryIdx);
          buffer = buffer.slice(boundaryIdx + sepLen);
          processBlock(rawBlock);
          boundaryIdx = buffer.search(/\r?\n\r?\n/);
        }
      }

      // Flush remaining decoder bytes and any trailing SSE block
      buffer += decoder.decode();
      if (buffer.trim()) {
        processBlock(buffer);
      }

      if (!receivedComplete && !receivedError) {
        if (options.signal?.aborted) {
          return;
        }
        callbacks.onError?.({
          status: 502,
          message: emittedAnyDelta
            ? 'The connection dropped before Astra finished the final paragraph. Your partial lesson is preserved — tap Retry to regenerate cleanly in your selected mode.'
            : 'The connection ended before Astra could start responding. Your selected mode was preserved — tap Retry to try again.',
          retryable: true,
          partialReceived: emittedAnyDelta,
        });
      }
      return;
    } catch (err) {
      if (options.signal?.aborted && !timedOut) {
        return;
      }

      if (timedOut) {
        callbacks.onError?.({
          status: 504,
          message:
            'Astra waited the full 5 minutes without completing the response. Your selected mode was preserved — tap Retry to try again.',
          retryable: true,
          partialReceived: emittedAnyDelta,
        });
        return;
      }

      if (!emittedAnyDelta && attempts <= maxRetries) {
        callbacks.onStatus?.({ message: 'Connection interrupted — retrying...' });
        await defaultSleep(750 * attempts);
        continue;
      }

      const fallbackMsg = err instanceof Error ? redactSecrets(err.message) : '';
      callbacks.onError?.({
        status: 0,
        message: emittedAnyDelta
          ? 'The network stream was interrupted mid-lesson. Your partial text is preserved — tap Retry to regenerate completely in your selected mode.'
          : fallbackMsg && /failed to fetch|network/i.test(fallbackMsg)
          ? 'Could not connect to Astra right now. Please check your connection and tap Retry.'
          : 'The connection to Astra was interrupted. Your selected mode was preserved — tap Retry to try again.',
        retryable: true,
        partialReceived: emittedAnyDelta,
      });
      return;
    } finally {
      clearTimeout(timeoutTimer);
      if (options.signal) {
        options.signal.removeEventListener('abort', onExternalAbort);
      }
    }
  }
}
