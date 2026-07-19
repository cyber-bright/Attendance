import { apiGetGymSubscribers, apiGetPlan } from '../api/memberships';
import { apiGetGymPayments } from '../api/payments';
import { NotificationEvent } from '../components/NotificationRow';

// Shared between app/(owner)/notifications.tsx (renders the list) and
// app/(owner)/_layout.tsx (diffs it against the last check to fire a banner)
// so the "what counts as an event" logic only lives in one place.
export async function loadOwnerNotificationEvents(gymId: string): Promise<NotificationEvent[]> {
  const [subs, payments] = await Promise.all([
    apiGetGymSubscribers(gymId),
    apiGetGymPayments(gymId),
  ]);

  const uniquePlanIds = [...new Set([...subs.map((s) => s.planId), ...payments.map((p) => p.planId)])];
  const plans = await Promise.all(uniquePlanIds.map((id) => apiGetPlan(id).catch(() => null)));
  const planNameById = Object.fromEntries(
    plans.filter((p): p is NonNullable<typeof p> => p != null).map((p) => [p.id, p.name])
  );
  // Payments only carry memberId, not a name — subscribers already carry
  // userName, so cross-reference rather than adding a new lookup.
  const nameByMemberId = Object.fromEntries(subs.map((s) => [s.userId, s.userName]));

  const list: NotificationEvent[] = [];

  for (const sub of subs) {
    if (sub.status === 'active' || sub.status === 'pending') {
      list.push({
        id: `sub-${sub.id}`,
        icon: 'person-add-outline',
        tone: 'volt',
        title: 'New subscriber',
        subtitle: `${sub.userName || 'A member'} joined ${planNameById[sub.planId] ?? 'a plan'}`,
        date: sub.startedOn,
      });
    }
  }

  for (const p of payments) {
    const memberName = nameByMemberId[p.memberId] ?? 'A member';
    if (p.status === 'SUCCESS') {
      list.push({
        id: `pay-${p.id}`,
        icon: 'cash-outline',
        tone: 'volt',
        title: 'Payment received',
        subtitle: `GHS ${p.amount} from ${memberName} (${planNameById[p.planId] ?? 'plan'})`,
        date: p.createdAt,
      });
    } else if (p.status === 'FAILED') {
      list.push({
        id: `pay-${p.id}`,
        icon: 'close-circle-outline',
        tone: 'ink',
        title: 'Payment failed',
        subtitle: `${memberName}'s payment of GHS ${p.amount} did not go through`,
        date: p.createdAt,
      });
    }
  }

  list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return list;
}
