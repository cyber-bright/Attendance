export type Plan = {
  id: string;
  gymId: string;
  name: string;
  price: number;
  period: 'month' | 'year';
  perks: string[];
};

export type Gym = {
  id: string;
  ownerId: string;
  name: string;
  location: string;
  rating?: number; // not yet tracked by the Gym Service backend
  tags: string[];
  description: string;
  color: string; // accent used on the gym's card/header
  isActive: boolean;
};

export type Subscription = {
  id: string;
  userId: string;
  userName: string;
  gymId: string;
  planId: string;
  status: 'active' | 'pending' | 'cancelled';
  startedOn: string;
  endDate: string;
  // Set once the member has chosen "queue for later" against this row.
  // A 'cancelled' row (the app's status folds EXPIRED into this) with a
  // non-null queuedPlanId means: this plan lapsed and a queued plan is
  // waiting to be paid for.
  queuedPlanId: string | null;
};

// The gyms/plans/subscriptions demo arrays that used to live here (and every
// screen's silent "backend unreachable -> fall back to this" catch block) have
// been removed — every screen now surfaces a real error + retry instead of
// quietly rendering fake data that looked identical to the real thing.
