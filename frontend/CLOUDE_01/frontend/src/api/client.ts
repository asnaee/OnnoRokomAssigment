const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '');
const TIMEOUT_MS = 30000;

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

function fallbackMessage(status: number): string {
  if (status === 400) return 'ইনপুটে ভুল আছে। তথ্য দেখে আবার চেষ্টা করুন।';
  if (status === 404) return 'যা খুঁজছেন তা পাওয়া যায়নি।';
  if (status === 409) return 'এই কাজটি আগেই হয়ে গেছে।';
  if (status === 422) return 'এই কাজটি করা যাবে না।';
  if (status >= 500) return 'সার্ভারে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।';
  return 'অপ্রত্যাশিত সমস্যা হয়েছে।';
}

export function errMsg(e: unknown): string {
  return e instanceof ApiError ? e.message : 'অপ্রত্যাশিত সমস্যা হয়েছে। আবার চেষ্টা করুন।';
}

interface Options {
  body?: unknown;
  query?: Record<string, string | undefined>;
  idemKey?: string;
}

export async function request<T>(method: string, path: string, opts: Options = {}): Promise<T> {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(opts.query ?? {})) {
    if (v) params.set(k, v);
  }
  const qs = params.toString();
  const url = `${BASE}${path}${qs ? `?${qs}` : ''}`;

  const headers: Record<string, string> = {};
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
  if (opts.idemKey) headers['Idempotency-Key'] = opts.idemKey;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: ctrl.signal,
    });
  } catch (e) {
    const aborted = e instanceof DOMException && e.name === 'AbortError';
    throw new ApiError(
      0,
      aborted ? 'timeout' : 'network',
      aborted
        ? 'সার্ভার সময়মতো উত্তর দেয়নি। আবার চেষ্টা করুন।'
        : 'সার্ভারে পৌঁছানো যাচ্ছে না। Backend চালু আছে কিনা আর ইন্টারনেট সংযোগ দেখুন।',
    );
  } finally {
    clearTimeout(timer);
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    const body = data as { code?: string; message?: string } | null;
    throw new ApiError(res.status, body?.code ?? 'error', body?.message || fallbackMessage(res.status));
  }
  return data as T;
}
