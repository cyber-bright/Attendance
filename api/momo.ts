import { apiRequest } from './client';
import { MEMBERSHIP_BASE_URL, ENDPOINTS } from './config';

// Mirrors membership-service's MomoRequestToPayRequestDTO — deliberately no
// amount field, the backend derives price from the plan server-side.
export type MomoRequestToPayRequest = {
  planId: string;
  phone: string;
};

export type MomoRequestToPayResponse = {
  referenceId: string;
  status: 'PENDING';
};

export type MomoStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

export type MomoStatusResponse = {
  referenceId: string;
  status: MomoStatus;
  subscriptionId: string | null;
  reason: string | null;
};

export async function apiRequestToPay(request: MomoRequestToPayRequest): Promise<MomoRequestToPayResponse> {
  return apiRequest(MEMBERSHIP_BASE_URL, ENDPOINTS.momo.requestToPay, {
    method: 'POST',
    body: request,
  });
}

export async function apiGetMomoStatus(referenceId: string): Promise<MomoStatusResponse> {
  return apiRequest(MEMBERSHIP_BASE_URL, ENDPOINTS.momo.status(referenceId));
}

// Ghana MTN MoMo local numbers: 0 + (24|25|53|54|55|59) + 7 digits.
// Mirrors membership-service's MomoPhoneUtil.normalize() — validating here
// gives an instant error instead of a round trip for an obviously-wrong number.
const GH_MTN_LOCAL = /^0(24|25|53|54|55|59)\d{7}$/;
const GH_MTN_MSISDN = /^233(24|25|53|54|55|59)\d{7}$/;

export function isValidMomoPhone(phone: string): boolean {
  // Mirror the backend's cleanup so "+233 24 123 4567" or "024-123-4567"
  // validate the same way here as they will once normalized server-side.
  let cleaned = phone.trim().replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+')) cleaned = cleaned.slice(1);
  return GH_MTN_LOCAL.test(cleaned) || GH_MTN_MSISDN.test(cleaned);
}

// MTN's raw reason codes from a FAILED requesttopay -> a message a member can
// actually act on. Falls back to a generic message for anything unlisted
// (MTN's sandbox docs don't guarantee this list is exhaustive).
const REASON_MESSAGES: Record<string, string> = {
  NOT_ENOUGH_FUNDS: 'Insufficient funds on this MoMo account.',
  PAYER_NOT_FOUND: 'This phone number is not registered for MoMo.',
  PAYER_LIMIT_REACHED: 'This MoMo account has reached its transaction limit.',
  PAYMENT_NOT_APPROVED: 'The payment was not approved on your phone.',
  APPROVAL_REJECTED: 'The payment was declined.',
  EXPIRED: 'The payment request expired before it was approved.',
  TRANSACTION_CANCELED: 'The payment was cancelled.',
  RESOURCE_NOT_FOUND: 'This transaction could not be found.',
  INTERNAL_PROCESSING_ERROR: 'MoMo had a processing error. Please try again.',
  SERVICE_UNAVAILABLE: 'MoMo is temporarily unavailable. Please try again shortly.',
};

export function describeMomoFailure(reason: string | null): string {
  if (!reason) return 'The payment failed. Please try again.';
  return REASON_MESSAGES[reason] ?? `The payment failed (${reason}). Please try again.`;
}
