import type {
  ApiErrorResponse,
  ApiSuccessResponse,
  AuthUser,
  HealthData,
  LoginPayload,
  RegisterPayload,
  RegisterResponseData,
} from "@/types/api";

const DEFAULT_API_BASE_URL = "http://localhost:8000/api/v1";
const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * In-memory CSRF token synchronized from FastAPI `/auth/login`, `/auth/me`,
 * and `/auth/refresh`. Never stored in localStorage or sessionStorage.
 */
let inMemoryCsrfToken: string | null = null;

export function setCsrfToken(token: string | null): void {
  inMemoryCsrfToken = token;
}

function readCsrfCookie(): string | null {
  if (typeof document === "undefined") {
    return null;
  }
  const match = document.cookie.match(/(?:^|;\s*)placement_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

export function getCsrfToken(): string | null {
  return inMemoryCsrfToken ?? readCsrfCookie();
}

export function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_URL || DEFAULT_API_BASE_URL).replace(/\/+$/, "");
}

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code = "API_ERROR") {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
  }
}

/**
 * Execute an API request against the FastAPI backend with HTTP-only cookie
 * credentials and automatic CSRF header injection on state-changing methods.
 */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<ApiSuccessResponse<T>> {
  const url = `${getApiBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;
  const method = (init?.method || "GET").toUpperCase();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(init?.headers as Record<string, string> | undefined),
  };

  if (STATE_CHANGING_METHODS.has(method)) {
    const csrf = getCsrfToken();
    if (csrf) {
      headers["X-CSRF-Token"] = csrf;
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      method,
      credentials: "include",
      headers,
    });
  } catch {
    throw new ApiClientError("Unable to reach backend service", 503, "NETWORK_ERROR");
  }

  let body: ApiSuccessResponse<T> | ApiErrorResponse | null = null;
  try {
    body = (await response.json()) as ApiSuccessResponse<T> | ApiErrorResponse;
  } catch {
    body = null;
  }

  if (!response.ok || !body || !body.success) {
    const errBody = body as ApiErrorResponse | null;
    throw new ApiClientError(
      errBody?.message || `Request failed with status ${response.status}`,
      response.status,
      errBody?.error?.code || "HTTP_ERROR"
    );
  }

  return body;
}

export async function fetchHealth(): Promise<ApiSuccessResponse<HealthData>> {
  return apiFetch<HealthData>("/health/");
}

export async function fetchCurrentUser(): Promise<AuthUser> {
  const res = await apiFetch<AuthUser>("/auth/me");
  setCsrfToken(res.data.csrf_token);
  return res.data;
}

export async function loginUser(payload: LoginPayload): Promise<AuthUser> {
  const res = await apiFetch<AuthUser>("/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  setCsrfToken(res.data.csrf_token);
  return res.data;
}

export async function registerUser(
  payload: RegisterPayload
): Promise<ApiSuccessResponse<RegisterResponseData>> {
  return apiFetch<RegisterResponseData>("/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function logoutUser(): Promise<void> {
  await apiFetch<{ logged_out: boolean }>("/auth/logout", {
    method: "POST",
  });
  setCsrfToken(null);
}
