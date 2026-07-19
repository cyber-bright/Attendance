import { apiRequest } from './client';
import { MEMBERSHIP_BASE_URL, ENDPOINTS } from './config';

// Payments are recorded automatically server-side when a member subscribes
// (see membership-service's SubscriptionServiceImpl) — there's no client-side
// "pay" action to call. These are read-only history endpoints; no screen
// consumes them yet, but they're wired up and ready for one.
export type Payment = {
  id: string;
  memberId: string;
  planId: string;
  gymId: string;
  amount: number;
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  transactionRef: string;
  createdAt: string;
};

export async function apiGetMyPayments(): Promise<Payment[]> {
  return apiRequest(MEMBERSHIP_BASE_URL, ENDPOINTS.memberships.myPayments);
}

export async function apiGetGymPayments(gymId: string): Promise<Payment[]> {
  return apiRequest(MEMBERSHIP_BASE_URL, ENDPOINTS.memberships.gymPayments(gymId));
}
