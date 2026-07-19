import { apiRequest, setToken, clearToken } from './client';
import { AUTH_BASE_URL, ENDPOINTS } from './config';
import { Role } from '../context/AuthContext';

export type AuthResponse = {
  token: string;
  id: string;
  fullName: string;
  email: string;
  role: Role;
};

// The backend only accepts/returns "OWNER" or "MEMBER" (uppercase); the app's
// internal Role vocabulary is 'owner' | 'user' to match the (owner)/(user) route groups.
type BackendRole = 'OWNER' | 'MEMBER';
type BackendAuthResponse = Omit<AuthResponse, 'role'> & { role: BackendRole };

const toBackendRole = (role: Role): BackendRole => (role === 'owner' ? 'OWNER' : 'MEMBER');
const fromBackendRole = (role: BackendRole): Role => (role === 'OWNER' ? 'owner' : 'user');

// No role is sent here — LoginRequest on the backend has no role field, and the
// JWT is always issued from the account's real stored role regardless of what's sent.
export async function apiLogin(email: string, password: string): Promise<AuthResponse> {
const res = await apiRequest<BackendAuthResponse>(AUTH_BASE_URL, ENDPOINTS.auth.login, {
    method: 'POST',
    auth: false,
    body: { email, password },
  });
  await setToken(res.token);
  return { ...res, role: fromBackendRole(res.role) };
}

export async function apiSignup(name: string, email: string, password: string, role: Role): Promise<AuthResponse> {
const res = await apiRequest<BackendAuthResponse>(AUTH_BASE_URL, ENDPOINTS.auth.signup, {
    method: 'POST',
    auth: false,
    body: { fullName: name, email, password, role: toBackendRole(role) },
  });
  await setToken(res.token);
  return { ...res, role: fromBackendRole(res.role) };
}

export async function apiLogout(): Promise<void> {
  await clearToken();
}

export async function apiGetMe(): Promise<Omit<AuthResponse, 'token'>> {
  const res = await apiRequest<Omit<BackendAuthResponse, 'token'>>(AUTH_BASE_URL, ENDPOINTS.auth.me);
  return { ...res, role: fromBackendRole(res.role) };
}
