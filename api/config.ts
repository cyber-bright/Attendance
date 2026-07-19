// Each microservice runs on its own port locally.
// Replace the IP below with your current laptop IP (check with ipconfig).
// "localhost" will NOT work from a phone running Expo Go.

const HOST = process.env.EXPO_PUBLIC_HOST ?? '172.20.10.3'; // <-- update to your current IP

export const AUTH_BASE_URL = `http://${HOST}:8081`;
export const GYM_BASE_URL = `http://${HOST}:8082`;
export const MEMBERSHIP_BASE_URL = `http://${HOST}:8083`;

export const ENDPOINTS = {
  auth: {
    login: '/api/auth/login',
    signup: '/api/auth/register',
    me: '/api/auth/me',
  },
  gyms: {
    list: '/api/gyms',
    mine: '/api/gyms/mine',
    detail: (id: string) => `/api/gyms/${id}`,
    create: '/api/gyms',
    update: (id: string) => `/api/gyms/${id}`,
    delete: (id: string) => `/api/gyms/${id}`,
  },
  memberships: {
    plansForGym: (gymId: string) => `/api/gyms/${gymId}/plans`,
    createPlan: (gymId: string) => `/api/gyms/${gymId}/plans`,
    plan: (planId: string) => `/api/plans/${planId}`,
    updatePlan: (planId: string) => `/api/plans/${planId}`,
    deletePlan: (planId: string) => `/api/plans/${planId}`,
    subscribe: '/api/subscriptions',
    mySubscriptions: '/api/subscriptions/me',
    gymSubscribers: (gymId: string) => `/api/gyms/${gymId}/subscribers`,
    myPayments: '/api/payments/me',
    gymPayments: (gymId: string) => `/api/gyms/${gymId}/payments`,
    queuePlan: (gymId: string) => `/api/gyms/${gymId}/subscriptions/queue-plan`,
  },
  momo: {
    requestToPay: '/api/momo/request-to-pay',
    status: (referenceId: string) => `/api/momo/status/${referenceId}`,
  },
};
