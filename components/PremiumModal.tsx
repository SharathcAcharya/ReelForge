"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Crown, X } from "lucide-react";
import AnimatedButton from "./AnimatedButton";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";

interface PremiumModalProps {
  isOpen: boolean;
  onClose: () => void;
  message?: string;
}

export default function PremiumModal({ isOpen, onClose, message }: PremiumModalProps) {
  const { user } = useAuth();

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/60 backdrop-blur-md"
            onClick={onClose}
          />
          
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            className="relative w-full max-w-md glass-card border-purple-500/50 shadow-[0_0_50px_rgba(168,85,247,0.3)] overflow-hidden"
          >
            {/* Background Glow */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/20 rounded-full blur-[80px] pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-600/20 rounded-full blur-[80px] pointer-events-none" />

            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-neutral-400 hover:text-white z-10"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="p-8 flex flex-col items-center text-center relative z-10">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-400 flex items-center justify-center mb-6 shadow-[0_0_30px_rgba(245,158,11,0.4)]">
                <Crown className="w-8 h-8 text-white" />
              </div>
              
              <h2 className="text-2xl font-bold text-white mb-3">
                Credit Limit Reached
              </h2>
              <p className="text-neutral-300 mb-8">
                {message || "You've reached the limit of your current plan. Upgrade to Pro to continue generating viral AI reels."}
              </p>

              <div className="w-full space-y-4">
                <Link href="/pricing" onClick={onClose} className="block w-full">
                  <AnimatedButton className="w-full">
                    <Sparkles className="w-5 h-5" />
                    Upgrade to Pro
                  </AnimatedButton>
                </Link>
                <button
                  onClick={onClose}
                  className="w-full py-3 text-neutral-400 hover:text-white transition-colors text-sm font-medium"
                >
                  Maybe later
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
