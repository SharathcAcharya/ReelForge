"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import AnimatedButton from "@/components/AnimatedButton";
import { Check, Sparkles, Zap } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { BILLING_PLANS, type PurchasablePlan } from "@/lib/billing/plans";

interface RazorpayPaymentResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayFailureResponse {
  error?: { description?: string };
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  handler: (response: RazorpayPaymentResponse) => Promise<void>;
  prefill: { name: string; email: string };
  theme: { color: string };
}

interface RazorpayCheckout {
  new(options: RazorpayCheckoutOptions): {
    on(event: "payment.failed", callback: (response: RazorpayFailureResponse) => void): void;
    open(): void;
  };
}

declare global {
  interface Window {
    Razorpay?: RazorpayCheckout;
  }
}

export default function PricingPage() {
  const { user, dbUser, refreshDbUser } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [payments, setPayments] = useState<Array<{ _id: string; plan: string; amount: number; currency: string; status: string; createdAt: string }>>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<PurchasablePlan["id"]>("PRO_20");
  const selectedPlan = BILLING_PLANS[selectedPlanId];

  useEffect(() => {
    let active = true;
    async function loadPayments() {
      if (!user) {
        setPayments([]);
        return;
      }
      try {
        const token = await user.getIdToken();
        const response = await axios.get("/api/payments", { headers: { Authorization: `Bearer ${token}` } });
        if (active) setPayments(response.data.payments || []);
      } catch (error) {
        console.error("Unable to load payment history", error);
      }
    }
    void loadPayments();
    return () => { active = false; };
  }, [user]);

  const isPro = dbUser?.plan === "PRO";

  const handleUpgrade = async () => {
    if (!user) {
      toast.error("Please login first");
      router.push("/");
      return;
    }
    try {
      setLoading(true);
      const key = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      if (!key || !window.Razorpay) throw new Error("Payment checkout is not available. Please try again later.");
      const token = await user.getIdToken();
      
      // 1. Create order
      const { data: order } = await axios.post(
        "/api/payments/create-order",
        { planId: selectedPlan.id },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // 2. Open Razorpay Checkout
      const options: RazorpayCheckoutOptions = {
        key,
        amount: order.amount,
        currency: order.currency,
        name: "ReelForge AI",
        description: `${selectedPlan.name} credit pack`,
        order_id: order.orderId,
        handler: async function (response: RazorpayPaymentResponse) {
          try {
            // 3. Verify Payment
            await axios.post(
              "/api/payments/verify",
              {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              },
              { headers: { Authorization: `Bearer ${token}` } }
            );

            await refreshDbUser();
            toast.success("Credits added to your account.");
            router.push("/dashboard");
          } catch (err) {
            console.error(err);
            toast.error("Payment verification failed.");
          }
        },
        prefill: {
          name: dbUser?.name || "",
          email: dbUser?.email || "",
        },
        theme: {
          color: "#9333ea", // purple-600
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", function (response: RazorpayFailureResponse) {
        toast.error(response.error?.description || "Payment failed");
      });
      rzp.open();
    } catch (error: unknown) {
      console.error(error);
      const message = axios.isAxiosError<{ error?: string }>(error)
        ? error.response?.data?.error
        : error instanceof Error ? error.message : undefined;
      toast.error(message || "Failed to initiate payment");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />
      <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
        {/* Background Gradients */}
        <div className="absolute top-0 w-[80%] h-[50%] bg-purple-600/20 rounded-full blur-[150px] pointer-events-none" />

        <div className="text-center mb-12 z-10">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4">
            Level up your <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">Content Game</span>
          </h1>
          <p className="text-neutral-400 text-lg max-w-xl mx-auto">
            Choose the perfect plan to generate viral shorts at scale. Unlock premium AI models and more credits.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-5xl w-full z-10">
          {/* FREE PLAN */}
          <div className="glass-card p-8 flex flex-col relative overflow-hidden border-white/5 hover:border-white/10 transition-colors">
            <h3 className="text-2xl font-bold text-white mb-2">{BILLING_PLANS.FREE.name}</h3>
            <div className="flex items-baseline gap-2 mb-6">
              <span className="text-4xl font-bold text-white">{BILLING_PLANS.FREE.displayPrice}</span>
              <span className="text-neutral-500">/ forever</span>
            </div>
            <p className="text-neutral-400 mb-8 h-12">Perfect to test out the ReelForge magic.</p>
            
            <ul className="space-y-4 mb-8 flex-1">
              {BILLING_PLANS.FREE.features.map((feature) => (
                <li key={feature} className="flex items-center gap-3 text-neutral-300">
                  <Check className="h-5 w-5 text-neutral-500" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <AnimatedButton variant="secondary" className="w-full" disabled={isPro}>
              {isPro ? "Current Plan" : "Active"}
            </AnimatedButton>
          </div>

          {/* PRO PLAN */}
          <div className="glass-card p-8 flex flex-col relative overflow-hidden border-purple-500/50 shadow-[0_0_30px_rgba(168,85,247,0.15)] transform md:-translate-y-4">
            <div className="absolute top-0 right-0 bg-gradient-to-r from-purple-600 to-blue-600 text-white text-xs font-bold px-3 py-1 rounded-bl-lg">
              MOST POPULAR
            </div>
            <div className="absolute top-[-50%] left-[-50%] w-full h-full bg-gradient-to-br from-purple-500/10 to-transparent pointer-events-none" />

            <div className="flex items-center gap-3 mb-2">
              <Zap className="w-6 h-6 text-purple-400" />
              <h3 className="text-2xl font-bold text-white">Pro Creator</h3>
            </div>
            <div className="flex items-baseline gap-2 mb-6">
              <span className="text-4xl font-bold text-white">{selectedPlan.displayPrice}</span>
              <span className="text-neutral-500">/ one-time</span>
            </div>
            <p className="text-purple-300/80 mb-5">One-time credit pack. No recurring charge.</p>

            <div className="grid grid-cols-2 gap-3 mb-6" role="group" aria-label="Credit pack">
              {(["PRO_20", "PRO_50"] as const).map((planId) => {
                const plan = BILLING_PLANS[planId];
                const selected = planId === selectedPlanId;
                return (
                  <button
                    key={planId}
                    type="button"
                    onClick={() => setSelectedPlanId(planId)}
                    aria-pressed={selected}
                    className={`rounded-xl border p-3 text-left transition-colors ${selected ? "border-purple-400 bg-purple-500/10" : "border-white/10 bg-white/[0.03] hover:border-white/20"}`}
                  >
                    <span className="block text-sm font-semibold text-white">{plan.credits} credits</span>
                    <span className="block text-xs text-neutral-400">{plan.displayPrice}</span>
                  </button>
                );
              })}
            </div>
            
            <ul className="space-y-4 mb-8 flex-1">
              <li className="flex items-center gap-3 text-neutral-100">
                <Check className="w-5 h-5 text-purple-400" />
                <span><strong className="text-white">{selectedPlan.credits} credits</strong> instantly</span>
              </li>
              {selectedPlan.features.map((feature) => (
                <li key={feature} className="flex items-center gap-3 text-neutral-100">
                  <Check className="w-5 h-5 text-purple-400" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <AnimatedButton 
              className="w-full" 
              onClick={handleUpgrade}
              isLoading={loading}
            >
              <Sparkles className="w-5 h-5" />
              {`Buy ${selectedPlan.credits} credits`}
            </AnimatedButton>
          </div>
        </div>

        {user && (
          <section className="z-10 mt-10 w-full max-w-5xl" aria-labelledby="payment-history-heading">
            <h2 id="payment-history-heading" className="mb-4 text-lg font-semibold text-white">Payment history</h2>
            {payments.length === 0 ? (
              <p className="text-sm text-neutral-500">No purchases yet.</p>
            ) : (
              <div className="overflow-x-auto border-y border-white/10">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase text-neutral-500">
                    <tr><th className="py-3 pr-4">Date</th><th className="py-3 pr-4">Pack</th><th className="py-3 pr-4">Amount</th><th className="py-3">Status</th></tr>
                  </thead>
                  <tbody>
                    {payments.map((payment) => (
                      <tr key={payment._id} className="border-t border-white/5 text-neutral-300">
                        <td className="py-3 pr-4">{new Date(payment.createdAt).toLocaleDateString()}</td>
                        <td className="py-3 pr-4">{payment.plan}</td>
                        <td className="py-3 pr-4">{new Intl.NumberFormat("en-IN", { style: "currency", currency: payment.currency }).format(payment.amount / 100)}</td>
                        <td className="py-3 capitalize">{payment.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </>
  );
}
