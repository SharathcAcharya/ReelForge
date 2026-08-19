"use client";

import React, { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { auth } from "@/lib/auth/firebase";
import AnimatedButton from "@/components/AnimatedButton";
import { Check, Sparkles, Zap } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import Script from "next/script";

export default function PricingPage() {
  const { user, dbUser } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const isPro = dbUser?.plan === "PRO";

  const handleUpgrade = async () => {
    if (!user) {
      toast.error("Please login first");
      router.push("/");
      return;
    }
    if (isPro) {
      toast.success("You are already on the Pro plan!");
      return;
    }

    try {
      setLoading(true);
      const token = await user.getIdToken();
      
      // 1. Create order
      const { data: order } = await axios.post(
        "/api/payments/create-order",
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // 2. Open Razorpay Checkout
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: order.amount,
        currency: order.currency,
        name: "ReelForge AI",
        description: "Upgrade to PRO Plan",
        order_id: order.orderId,
        handler: async function (response: any) {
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

            toast.success("Successfully upgraded to PRO! Reloading...", { duration: 4000 });
            setTimeout(() => {
              window.location.href = "/dashboard";
            }, 2000);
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

      const rzp = new (window as any).Razorpay(options);
      rzp.on("payment.failed", function (response: any) {
        toast.error(response.error.description || "Payment failed");
      });
      rzp.open();
    } catch (error: any) {
      console.error(error);
      toast.error(error.response?.data?.error || "Failed to initiate payment");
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
            <h3 className="text-2xl font-bold text-white mb-2">Free Trial</h3>
            <div className="flex items-baseline gap-2 mb-6">
              <span className="text-4xl font-bold text-white">$0</span>
              <span className="text-neutral-500">/ forever</span>
            </div>
            <p className="text-neutral-400 mb-8 h-12">Perfect to test out the ReelForge magic.</p>
            
            <ul className="space-y-4 mb-8 flex-1">
              <li className="flex items-center gap-3 text-neutral-300">
                <Check className="w-5 h-5 text-neutral-500" />
                <span>2 Free Credits (Lifetime)</span>
              </li>
              <li className="flex items-center gap-3 text-neutral-300">
                <Check className="w-5 h-5 text-neutral-500" />
                <span>Standard AI Generation</span>
              </li>
              <li className="flex items-center gap-3 text-neutral-300 opacity-50">
                <Check className="w-5 h-5 text-neutral-600" />
                <span className="line-through">Advanced LLMs (Llama 70B)</span>
              </li>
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
              <span className="text-4xl font-bold text-white">₹999</span>
              <span className="text-neutral-500">/ one-time</span>
            </div>
            <p className="text-purple-300/80 mb-8 h-12">For serious creators who want to scale their audience fast.</p>
            
            <ul className="space-y-4 mb-8 flex-1">
              <li className="flex items-center gap-3 text-neutral-100">
                <Check className="w-5 h-5 text-purple-400" />
                <span><strong className="text-white">20 Credits</strong> instantly</span>
              </li>
              <li className="flex items-center gap-3 text-neutral-100">
                <Check className="w-5 h-5 text-purple-400" />
                <span>DeepSeek R1 Viral Analysis</span>
              </li>
              <li className="flex items-center gap-3 text-neutral-100">
                <Check className="w-5 h-5 text-purple-400" />
                <span>Llama 3.3 70B Hook Generation</span>
              </li>
              <li className="flex items-center gap-3 text-neutral-100">
                <Check className="w-5 h-5 text-purple-400" />
                <span>Priority processing queue</span>
              </li>
            </ul>

            <AnimatedButton 
              className="w-full" 
              onClick={handleUpgrade}
              isLoading={loading}
              disabled={isPro}
            >
              <Sparkles className="w-5 h-5" />
              {isPro ? "You are PRO" : "Upgrade to PRO"}
            </AnimatedButton>
          </div>
        </div>
      </div>
    </>
  );
}
