/**
 * API base URL. VITE_API_URL may be an absolute URL (production deployment,
 * e.g. the hosted Fastify backend origin) or a path prefix for same-origin/dev proxy
 * setups; it defaults to "/api/v1".
 */
const configuredApiUrl = (import.meta.env.VITE_API_URL || "/api/v1").replace(/\/+$/, "");
const API_BASE = configuredApiUrl.endsWith("/api/v1") ? configuredApiUrl : `${configuredApiUrl}/api/v1`;

export class ApiError extends Error {
  readonly status: number;
  readonly details?: Record<string, string>;

  constructor(
    message: string,
    status: number,
    details?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: "include",
  });
  const responseText = await response.text();
  let payload: unknown;
  if (responseText) {
    try {
      payload = JSON.parse(responseText);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const body = payload && typeof payload === "object" ? payload as {
      error?: { message?: string; details?: Record<string, string> };
    } : undefined;
    throw new ApiError(
      body?.error?.message ?? `Request failed (${response.status})`,
      response.status,
      body?.error?.details,
    );
  }

  return payload as T;
}

export function jsonBody(value: unknown): string {
  return JSON.stringify(value);
}
