/**
 * SWR fetcher utilities — every API call in the app should go through one of these.
 *
 * Rationale: the frontend has a `/api/*` → backend rewrite (next.config.mjs),
 * so callers pass relative paths like `/api/v3/passkey`. Never hard-code
 * `http://localhost:...` URLs.
 */

export class FetchError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown, message: string) {
    super(message);
    this.name = "FetchError";
    this.status = status;
    this.body = body;
  }
}

async function parseBody(res: Response): Promise<unknown> {
  const ct = res.headers.get("content-type") ?? "";
  if (ct.includes("application/json")) {
    try {
      return await res.json();
    } catch {
      return null;
    }
  }
  return await res.text();
}

/**
 * SWR GET fetcher.
 *
 * Treats *any* non-2xx as an error (callers can inspect `err.status` /
 * `err.body` to recover — e.g. `auth/check` 403 with `userNotLogin` payload).
 */
export async function fetcher<T = unknown>(input: RequestInfo | URL): Promise<T> {
  const res = await fetch(input, { credentials: "include" });
  const body = await parseBody(res);
  if (!res.ok) {
    throw new FetchError(res.status, body, `Request failed: ${res.status}`);
  }
  return body as T;
}

/**
 * SWR mutation fetcher (useSWRMutation).
 *
 * Usage:
 *   const { trigger } = useSWRMutation("/api/p/auth/check", mutationFetcher);
 *   await trigger({ method: "POST", body: {...} });
 */
export async function mutationFetcher<T = unknown>(
  url: string,
  {
    arg,
  }: {
    arg?: {
      method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
      body?: unknown;
      query?: Record<string, string | number | boolean | undefined>;
    };
  } = {},
): Promise<T> {
  const method = arg?.method ?? "POST";
  let target = url;
  if (arg?.query) {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(arg.query)) {
      if (v !== undefined) sp.set(k, String(v));
    }
    const qs = sp.toString();
    if (qs) target += (target.includes("?") ? "&" : "?") + qs;
  }
  const res = await fetch(target, {
    method,
    credentials: "include",
    headers: arg?.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: arg?.body !== undefined ? JSON.stringify(arg.body) : undefined,
  });
  const body = await parseBody(res);
  if (!res.ok) {
    throw new FetchError(res.status, body, `Request failed: ${res.status}`);
  }
  return body as T;
}
