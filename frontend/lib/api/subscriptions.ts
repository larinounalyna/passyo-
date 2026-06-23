import { apiRequest } from "./client";

export interface SubscriptionPlan {
  plan: string;
  name: string;
  price: number;
  seats: number;
  features: string[];
}

export interface Subscription {
  id: number;
  company_id: number;
  plan: string;
  status: string;
  seats: number;
  price_per_month: number | null;
  expires_at: string | null;
}

export async function getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  return apiRequest<SubscriptionPlan[]>("/subscriptions/plans");
}

export async function getMySubscription(): Promise<Subscription> {
  return apiRequest<Subscription>("/subscriptions/me");
}

export async function upgradeSubscription(plan: string, seats?: number): Promise<Subscription> {
  return apiRequest<Subscription>("/subscriptions/upgrade", {
    method: "POST",
    body: { plan, seats },
  });
}

export async function cancelSubscription(): Promise<Subscription> {
  return apiRequest<Subscription>("/subscriptions/cancel", { method: "POST" });
}
