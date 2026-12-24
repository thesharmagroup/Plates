export class ApiError extends Error { constructor(public status: number, message: string, public data: any) { super(message); } }
export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; raw?: Blob; type?: string } = {}): Promise<T> {
  const res = await fetch(path, {
    method: opts.method || (opts.body !== undefined || opts.raw ? 'POST' : 'GET'),
    headers: opts.raw ? { 'content-type': opts.type || opts.raw.type } : opts.body !== undefined ? { 'content-type': 'application/json' } : {},
    body: opts.raw ?? (opts.body !== undefined ? JSON.stringify(opts.body) : undefined),
    credentials: 'same-origin', cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || 'Something went wrong. Try again.', data);
  return data as T;
}
