"use client";

import React, { useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#0B0A10]">
        <div className="relative w-16 h-16">
          <div className="absolute inset-0 rounded-full border-t-2 border-purple-500 animate-spin" />
          <div className="absolute inset-2 rounded-full border-r-2 border-blue-500 animate-[spin_1.5s_reverse_infinite]" />
          <div className="absolute inset-4 rounded-full border-b-2 border-pink-500 animate-spin" />
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex h-screen w-full bg-[#0B0A10] overflow-hidden relative">
      {/* Sidebar with padding for the floating effect */}
      <div className="h-full py-4 pl-4 pr-2 w-72 flex-shrink-0 z-20">
        <Sidebar />
      </div>

      {/* Main Content Area */}
      <main className="flex-1 h-full overflow-y-auto relative z-10 p-4 pr-6">
        <div className="w-full h-full bg-[#13121A]/40 border border-white/[0.03] rounded-3xl shadow-2xl overflow-y-auto relative backdrop-blur-md">
          {/* Subtle inner top glow for the main content area */}
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent pointer-events-none" />
          
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="max-w-6xl mx-auto p-8 lg:p-12 h-full"
          >
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
