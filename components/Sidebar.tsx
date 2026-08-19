"use client";

import React from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Video, CreditCard, LogOut, Sparkles } from "lucide-react";
import { auth } from "@/lib/auth/firebase";
import { signOut } from "firebase/auth";

const NAV_ITEMS = [
  { name: "Dashboard", href: "/dashboard", icon: Home },
  { name: "Generate Reel", href: "/dashboard/generate", icon: Sparkles },
  { name: "My Reels", href: "/dashboard/reels", icon: Video },
  { name: "Pricing", href: "/pricing", icon: CreditCard },
];

const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  show: { opacity: 1, x: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } },
};

export default function Sidebar() {
  const pathname = usePathname();

  const handleLogout = async () => {
    await signOut(auth);
  };

  return (
    <div className="w-full h-full bg-[#13121A]/80 backdrop-blur-3xl border border-white/[0.05] shadow-[0_8px_32px_rgba(0,0,0,0.5)] p-5 flex flex-col justify-between rounded-3xl relative overflow-hidden">
      {/* Subtle background glow */}
      <div className="absolute -top-40 -left-40 w-80 h-80 bg-purple-600/10 rounded-full blur-[80px] pointer-events-none" />
      
      <div className="relative z-10">
        <div className="flex items-center gap-3 px-2 py-4 mb-8">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-blue-500 flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.3)]">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-white to-neutral-400 tracking-tight">
            ReelForge
          </h1>
        </div>

        <motion.nav 
          variants={containerVariants}
          initial="hidden"
          animate="show"
          className="space-y-2"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;

            return (
              <motion.div key={item.name} variants={itemVariants}>
                <Link href={item.href}>
                  <div
                    className={`group relative flex items-center gap-3 px-4 py-3.5 rounded-2xl transition-all duration-300 ${
                      isActive
                        ? "bg-purple-500/10 text-white"
                        : "text-neutral-400 hover:text-white hover:bg-white/[0.03]"
                    }`}
                  >
                    {/* Active State Background & Indicator */}
                    {isActive && (
                      <>
                        <motion.div 
                          layoutId="active-nav-bg"
                          className="absolute inset-0 bg-gradient-to-r from-purple-500/20 to-transparent rounded-2xl border border-purple-500/20"
                        />
                        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-purple-500 rounded-r-full shadow-[0_0_10px_rgba(168,85,247,0.5)]" />
                      </>
                    )}
                    
                    <Icon className={`w-5 h-5 relative z-10 transition-colors duration-300 ${isActive ? "text-purple-400" : "group-hover:text-neutral-200"}`} />
                    <span className="font-medium relative z-10">{item.name}</span>
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </motion.nav>
      </div>

      <div className="pb-2 relative z-10">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-3.5 rounded-2xl text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-colors border border-transparent hover:border-red-500/20 font-medium"
        >
          <LogOut className="w-5 h-5" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}
