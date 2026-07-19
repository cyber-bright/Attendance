import { apiRequest } from './client';
import { MEMBERSHIP_BASE_URL, ENDPOINTS } from './config';
import { Plan, Subscription } from '../data/mockData';

export async function apiListPlans(gymId: string): Promise<Plan[]> {
  return apiRequest(MEMBERSHIP_BASE_URL, ENDPOINTS.memberships.plansForGym(gymId));
}

export async function apiGetPlan(planId: string): Promise<Plan> {
  return apiRequest(MEMBERSHIP_BASE_URL, ENDPOINTS.memberships.plan(planId));
}

export type PlanInput = {
  name: string;
  price: number;
  period: 'month' | 'year';
  perks: string[];
};

export async function apiCreatePlan(gymId: string, input: PlanInput): Promise<Plan> {
  return apiRequest(MEMBERSHIP_BASE_URL, ENDPOINTS.memberships.createPlan(gymId), { method: 'POST', body: input });
}

export async function apiUpdatePlan(planId: string, input: Partial<PlanInput>): Promise<Plan> {
  return apiRequest(MEMBERSHIP_BASE_URL, ENDPOINTS.memberships.updatePlan(planId), { method: 'PUT', body: input });
}

export async function apiDeletePlan(planId: string): Promise<void> {
  await apiRequest(MEMBERSHIP_BASE_URL, ENDPOINTS.memberships.deletePlan(planId), { method: 'DELETE' });
}

export async function apiSubscribe(gymId: string, planId: string): Promise<Subscription> {
  return apiRequest(MEMBERSHIP_BASE_URL, ENDPOINTS.memberships.subscribe, { method: 'POST', body: { gymId, planId } });
}

export async function apiGetMySubscriptions(): Promise<Subscription[]> {
  return apiRequest(MEMBERSHIP_BASE_URL, ENDPOINTS.memberships.mySubscriptions);
}

export async function apiGetGymSubscribers(gymId: string): Promise<Subscription[]> {
  return apiRequest(MEMBERSHIP_BASE_URL, ENDPOINTS.memberships.gymSubscribers(gymId));
}

// "Queue for later" — member keeps their current plan, this one takes over
// once it expires (surfaced back via apiGetMySubscriptions().queuedPlanId).
export async function apiQueuePlan(gymId: string, planId: string): Promise<void> {
  await apiRequest(MEMBERSHIP_BASE_URL, ENDPOINTS.memberships.queuePlan(gymId), {
    method: 'POST',
    body: { planId },
  });
}
