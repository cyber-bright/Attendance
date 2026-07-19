import { apiRequest } from './client';
import { GYM_BASE_URL, ENDPOINTS } from './config';
import { Gym } from '../data/mockData';

// The Gym Service backend only has id/ownerId/name/description/location/facilities/
// isActive/createdAt — no tags, color, or rating concept exists there yet. Normalize
// its response into the shape the UI expects so screens don't crash on fields the
// backend hasn't implemented, instead of pretending the raw response already matches Gym.
type BackendGym = {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  location: string;
  facilities: string;
  isActive: boolean;
  createdAt: string;
};

const ACCENTS = ['#FF4433', '#C6FF3D', '#6B7280', '#3D7BFF', '#FFB13D'];

function accentFor(id: string): string {
  const hash = [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return ACCENTS[hash % ACCENTS.length];
}

// facilities is the backend's one free-text field for gym amenities — the UI's
// comma-separated tag list is stored there and parsed back out on the way in.
function tagsFromFacilities(facilities: string): string[] {
  return facilities ? facilities.split(',').map((t) => t.trim()).filter(Boolean) : [];
}

function toGym(res: BackendGym): Gym {
  return {
    id: res.id,
    ownerId: res.ownerId,
    name: res.name,
    location: res.location,
    description: res.description,
    tags: tagsFromFacilities(res.facilities),
    color: accentFor(res.id),
    isActive: res.isActive,
  };
}

export async function apiListGyms(query?: string): Promise<Gym[]> {
  const qs = query ? `?q=${encodeURIComponent(query)}` : '';
  const res = await apiRequest<BackendGym[]>(GYM_BASE_URL, `${ENDPOINTS.gyms.list}${qs}`);
  return res.map(toGym);
}

// The signed-in owner's own gyms, active or not — unlike apiListGyms (the
// public discover list), this doesn't hide a deactivated gym from its owner.
export async function apiListMyGyms(): Promise<Gym[]> {
  const res = await apiRequest<BackendGym[]>(GYM_BASE_URL, ENDPOINTS.gyms.mine);
  return res.map(toGym);
}

export async function apiGetGym(id: string): Promise<Gym> {
  const res = await apiRequest<BackendGym>(GYM_BASE_URL, ENDPOINTS.gyms.detail(id));
  return toGym(res);
}

// Matches CreateGymRequest/UpdateGymRequest on the backend exactly — there's no
// tags/color field there, so the tag list is sent as a comma-separated `facilities`
// string and the accent color stays a frontend-only concept (not persisted).
export type GymInput = {
  name: string;
  location: string;
  description: string;
  facilities: string;
};

export async function apiCreateGym(input: GymInput): Promise<Gym> {
  const res = await apiRequest<BackendGym>(GYM_BASE_URL, ENDPOINTS.gyms.create, { method: 'POST', body: input });
  return toGym(res);
}

export async function apiUpdateGym(id: string, input: Partial<GymInput> & { isActive?: boolean }): Promise<Gym> {
  const res = await apiRequest<BackendGym>(GYM_BASE_URL, ENDPOINTS.gyms.update(id), { method: 'PUT', body: input });
  return toGym(res);
}

// Soft-delete — the backend deactivates the gym rather than hard-deleting it
// (plans/subscriptions/payments in membership-service reference gymId with no
// DB-level foreign key, so a hard delete would orphan them).
export async function apiDeleteGym(id: string): Promise<void> {
  await apiRequest(GYM_BASE_URL, ENDPOINTS.gyms.delete(id), { method: 'DELETE' });
}
