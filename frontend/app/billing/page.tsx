"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/sidebar/sidebar";
import PageTitle from "@/components/page_title/page_title";
import { useAuth } from "@/contexts/AuthContext";
import {
  getSubscriptionPlans,
  getMySubscription,
  upgradeSubscription,
  SubscriptionPlan,
  Subscription,
} from "@/lib/api/subscriptions";
import { toast } from "sonner";
import { Check, Building2 } from "lucide-react";

export default function BillingPage() {
  const { user } = useAuth();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [current, setCurrent] = useState<Subscription | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user || user.account_type !== "company") return;
    Promise.all([getSubscriptionPlans(), getMySubscription()])
      .then(([p, s]) => {
        setPlans(p);
        setCurrent(s);
      })
      .catch(() => toast.error("Failed to load subscription data"))
      .finally(() => setLoading(false));
  }, [user]);

  const handleUpgrade = async (plan: string) => {
    try {
      const sub = await upgradeSubscription(plan);
      setCurrent(sub);
      toast.success(`Upgraded to ${plan} plan`);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Upgrade failed");
    }
  };

  if (user?.account_type !== "company") {
    return (
      <div className="app-shell">
        <Sidebar />
        <main className="app-content p-8">
          <PageTitle title="Billing" />
          <p className="text-neutral-500 mt-4">
            Individual professionals use the free tier. Company accounts manage subscriptions here.
          </p>
        </main>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <Sidebar />
      <main className="app-content p-8 max-w-5xl">
        <PageTitle title="Subscription Plans" />
        <p className="text-neutral-500 mb-8">
          {current ? `Current plan: ${current.plan} (${current.status})` : "Loading..."}
        </p>

        {loading ? (
          <div className="text-neutral-400">Loading plans...</div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
            {plans.map((plan) => (
              <div
                key={plan.plan}
                className={`border rounded-xl p-5 bg-white dark:bg-neutral-900 ${
                  current?.plan === plan.plan ? "border-indigo-500 ring-2 ring-indigo-200" : "border-neutral-200"
                }`}
              >
                <div className="flex items-center gap-2 mb-3">
                  <Building2 size={18} className="text-indigo-600" />
                  <h3 className="font-semibold">{plan.name}</h3>
                </div>
                <p className="text-2xl font-bold mb-1">
                  ${plan.price}
                  <span className="text-sm font-normal text-neutral-500">/mo</span>
                </p>
                <p className="text-xs text-neutral-500 mb-4">{plan.seats} seat(s)</p>
                <ul className="space-y-1 mb-4">
                  {plan.features.map((f) => (
                    <li key={f} className="text-sm flex items-start gap-1.5">
                      <Check size={14} className="text-emerald-500 mt-0.5 shrink-0" />
                      {f}
                    </li>
                  ))}
                </ul>
                <button
                  onClick={() => handleUpgrade(plan.plan)}
                  disabled={current?.plan === plan.plan}
                  className="w-full py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium disabled:opacity-50"
                >
                  {current?.plan === plan.plan ? "Current Plan" : "Select Plan"}
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
