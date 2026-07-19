import * as SecureStore from 'expo-secure-store';
// baseUrl is now passed in per-call instead of imported globally

const TOKEN_KEY = 'gymconnect_token';

export async function getToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function setToken(token: string): Promise<void> {
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch {
    // expo-secure-store has no web implementation — it throws there instead of
    // resolving. Swallow rather than crash login/signup on the web build;
    // getToken() below already tolerates a missing/unreadable token the same way.
  }
}

export async function clearToken(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // see setToken — no-op on platforms without SecureStore support.
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  auth?: boolean; // attach bearer token, default true
};

export async function apiRequest<T>(baseUrl: string, path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (err) {
    // Network failure — backend unreachable, wrong IP, no internet, etc.
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }

  let data: any = null;
  const text = await response.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      // Body wasn't JSON — likely hit the wrong server (e.g. a dev server
      // squatting on the expected port) rather than the real API. Treat this
      // as a failure instead of silently handing back the raw text/HTML.
      throw new ApiError(
        'Received an unexpected response from the server. Check that the right backend is running on this port.',
        response.status
      );
    }
  }

  if (!response.ok) {
    const message = (data && (data.message || data.error)) || `Request failed (${response.status})`;
    throw new ApiError(message, response.status);
  }

  return data as T;
}
