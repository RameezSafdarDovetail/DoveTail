// import { getAuthToken } from "../libs/authSession";

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

const API_SUBSCRIPTION_KEY = import.meta.env.VITE_API_OCP_APIM_SUBSCRIPTION_KEY;

export function apiUrl(path = "") {
  const base = API_BASE_URL.replace(/\/+$/, "");
  const normalizedPath = path.replace(/^\/+/, "");
  return normalizedPath ? `${base}/${normalizedPath}` : base;
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  // const token = getAuthToken();
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: {
      "Content-Type": "application/json",
      // ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
      "Ocp-Apim-Subscription-Key": API_SUBSCRIPTION_KEY,
    },
  });

  return parseApiResponse<T>(response);
}

export async function apiFormRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(apiUrl(path), {
    ...options,
    headers: {
      // ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
      "Ocp-Apim-Subscription-Key": API_SUBSCRIPTION_KEY,
    },
  });

  return parseApiResponse<T>(response);
}

export class ApiError extends Error {
  readonly status: number;
  readonly body: string;

  constructor(status: number, body: string) {
    super(body || `API request failed (${status})`);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

/** JSON `{ Code, Message }` bodies. Call only after checking the status. */
export function readApiStatusBody(body: string): {
  Code?: string;
  Message?: string;
} | null {
  try {
    const value = JSON.parse(body) as unknown;
    if (!value || typeof value !== "object") return null;
    const record = value as { Code?: unknown; Message?: unknown };
    return {
      Code: typeof record.Code === "string" ? record.Code : undefined,
      Message: typeof record.Message === "string" ? record.Message : undefined,
    };
  } catch {
    return null;
  }
}

function isTechnicalErrorText(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) return true;
  const lower = trimmed.toLowerCase();
  return (
    lower.includes("internal server error") ||
    lower.includes("activityid") ||
    lower.includes("statuscode") ||
    lower.includes("api request failed")
  );
}

/** User-facing API error text. Never returns raw JSON or gateway dumps. */
export function getFriendlyApiErrorMessage(
  error: unknown,
  fallback: string
): string {
  if (error instanceof ApiError) {
    const statusBody = readApiStatusBody(error.body);
    if (statusBody?.Message && !isTechnicalErrorText(statusBody.Message)) {
      return statusBody.Message.trim();
    }

    try {
      const parsed = JSON.parse(error.body) as {
        message?: unknown;
        Message?: unknown;
      };
      const candidate =
        typeof parsed.Message === "string"
          ? parsed.Message
          : typeof parsed.message === "string"
            ? parsed.message
            : "";
      if (candidate && !isTechnicalErrorText(candidate)) {
        return candidate.trim();
      }
    } catch {
      // plain-text body below
    }

    const plain = error.body?.trim() ?? "";
    if (plain && !isTechnicalErrorText(plain)) {
      return plain;
    }

    return fallback;
  }

  if (error instanceof Error) {
    const message = error.message.trim();
    if (message && !isTechnicalErrorText(message)) {
      return message;
    }
  }

  return fallback;
}

async function parseApiResponse<T>(response: Response): Promise<T> {
  const text = await response.text();

  if (!response.ok) {
    throw new ApiError(response.status, text);
  }

  if (response.status === 204 || !text) {
    return undefined as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    return text as T;
  }
}
