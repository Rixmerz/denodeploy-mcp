// Thin Deno Deploy v2 API client.
// Auth: Bearer token from DENO_DEPLOY_TOKEN.

const BASE_URL = Deno.env.get("DENO_DEPLOY_API_URL") ?? "https://api.deno.com";

function token(): string {
  const t = Deno.env.get("DENO_DEPLOY_TOKEN");
  if (!t) {
    throw new Error(
      "DENO_DEPLOY_TOKEN not set. Get one from https://dash.deno.com/account#access-tokens",
    );
  }
  return t;
}

export class ApiError extends Error {
  constructor(public status: number, public bodyText: string, msg: string) {
    super(msg);
  }
}

type Query = Record<string, string | number | boolean | undefined | null>;

function buildUrl(path: string, query?: Query): string {
  const url = new URL(path, BASE_URL);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v === undefined || v === null) continue;
      url.searchParams.set(k, String(v));
    }
  }
  return url.toString();
}

async function request(
  method: string,
  path: string,
  opts: { query?: Query; body?: unknown; accept?: string } = {},
): Promise<Response> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token()}`,
    Accept: opts.accept ?? "application/json",
  };
  let body: BodyInit | undefined;
  if (opts.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.body);
  }
  const res = await fetch(buildUrl(path, opts.query), { method, headers, body });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new ApiError(
      res.status,
      text,
      `Deno Deploy API ${method} ${path} → ${res.status} ${res.statusText}: ${text.slice(0, 500)}`,
    );
  }
  return res;
}

export async function apiGet<T = unknown>(path: string, query?: Query): Promise<T> {
  const r = await request("GET", path, { query });
  return await r.json() as T;
}

export async function apiPost<T = unknown>(
  path: string,
  body?: unknown,
  query?: Query,
): Promise<T> {
  const r = await request("POST", path, { body, query });
  if (r.status === 204) return undefined as T;
  const text = await r.text();
  return text ? JSON.parse(text) as T : undefined as T;
}

export async function apiPatch<T = unknown>(path: string, body?: unknown): Promise<T> {
  const r = await request("PATCH", path, { body });
  if (r.status === 204) return undefined as T;
  const text = await r.text();
  return text ? JSON.parse(text) as T : undefined as T;
}

export async function apiDelete(path: string): Promise<void> {
  await request("DELETE", path);
}

// Streaming endpoints (build_logs, progress, /apps/{app}/logs?stream=true) return
// SSE / NDJSON. For MCP we collect up to `maxLines` lines or until `timeoutMs`.
export async function apiStreamCollect(
  path: string,
  query?: Query,
  opts: { maxLines?: number; timeoutMs?: number } = {},
): Promise<string> {
  const maxLines = opts.maxLines ?? 500;
  const timeoutMs = opts.timeoutMs ?? 15_000;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token()}`,
      Accept: "text/event-stream, application/x-ndjson, application/json",
    };
    const res = await fetch(buildUrl(path, query), { headers, signal: ctrl.signal });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new ApiError(res.status, text, `stream ${path} → ${res.status}: ${text.slice(0, 300)}`);
    }
    if (!res.body) return "";
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    const lines: string[] = [];
    while (lines.length < maxLines) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const parts = buf.split("\n");
      buf = parts.pop() ?? "";
      for (const ln of parts) {
        if (ln.length === 0) continue;
        lines.push(ln);
        if (lines.length >= maxLines) break;
      }
    }
    if (buf.length > 0 && lines.length < maxLines) lines.push(buf);
    try {
      reader.cancel();
    } catch { /* ignore */ }
    return lines.join("\n");
  } catch (e) {
    if ((e as Error).name === "AbortError") {
      return "[stream timeout reached, partial output above]";
    }
    throw e;
  } finally {
    clearTimeout(timer);
  }
}
