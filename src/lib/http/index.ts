/**
 * Thin typed HTTP facade. Same role as the axios facade in the previous
 * challenge — a single transport boundary so the rest of the app never touches
 * `fetch` directly. fetch-based here because Next has no need for axios and we
 * want RSC/edge compatibility.
 */

const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  (typeof window === "undefined" ? "" : "");

interface RequestOptions extends Omit<RequestInit, "method" | "body"> {
  params?: Record<string, string | number | undefined>;
  body?: unknown;
}

function buildUrl(path: string, params?: RequestOptions["params"]): string {
  const url = `${BASE_URL}${path.startsWith("/") ? path : `/${path}`}`;
  if (!params) return url;

  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined) search.set(key, String(value));
  });
  const qs = search.toString();
  return qs ? `${url}?${qs}` : url;
}

async function request<T>(
  path: string,
  method: string,
  options: RequestOptions = {},
): Promise<T> {
  const { params, body, headers, ...rest } = options;

  const response = await fetch(buildUrl(path, params), {
    method,
    headers: {
      "Content-Type": "application/json",
      ...headers,
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...rest,
  });

  if (!response.ok) {
    const error = new Error(`Request failed: ${response.status}`) as Error & {
      status?: number;
    };
    error.status = response.status;
    throw error;
  }

  return response.json() as Promise<T>;
}

const http = {
  get: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, "GET", options),
  post: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, "POST", options),
  put: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, "PUT", options),
  patch: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, "PATCH", options),
  delete: <T>(path: string, options?: RequestOptions) =>
    request<T>(path, "DELETE", options),
};

export default http;
