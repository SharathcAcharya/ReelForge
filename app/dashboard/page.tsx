"use client";

import React, { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import { Sparkles, Video, Crown, Zap, ArrowRight, Activity, Calendar, Play } from "lucide-react";
import AnimatedButton from "@/components/AnimatedButton";
import Link from "next/link";
import { motion } from "framer-motion";
import axios from "axios";

export default function DashboardPage() {
  const { dbUser, user } = useAuth();
  const [hoveredCard, setHoveredCard] = useState<number | null>(null);
  const [recentReels, setRecentReels] = useState<any[]>([]);

  const isPro = dbUser?.plan === "PRO";
  const credits = dbUser?.credits || 0;

  useEffect(() => {
    async function fetchRecentReels() {
      if (!user) return;
      try {
        const token = await user.getIdToken();
        const res = await axios.get("/api/reels", {
          headers: { Authorization: `Bearer ${token}` }
        });
        // Just take the first 3 for the dashboard
        setRecentReels(res.data.reels.slice(0, 3));
      } catch (err) {
        console.error("Failed to fetch recent reels", err);
      }
    }
    fetchRecentReels();
  }, [user]);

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
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } },
  };

  return (
    <div className="space-y-10 pb-10">
      {/* Header section */}
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6"
      >
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/[0.03] border border-white/[0.05] mb-4">
            <Activity className="w-4 h-4 text-purple-400" />
            <span className="text-xs font-medium text-neutral-300">System Online • All Agents Ready</span>
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight leading-tight">
            Welcome back, <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-blue-400">
              {dbUser?.name?.split(" ")[0] || "Creator"}
            </span>
          </h1>
        </div>
        <Link href="/dashboard/generate">
          <AnimatedButton className="py-4">
            <Sparkles className="w-5 h-5" />
            Generate New Reel
          </AnimatedButton>
        </Link>
      </motion.div>

      {/* Stats Cards (Bento Box) */}
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="show"
        className="grid grid-cols-1 md:grid-cols-12 gap-6"
      >
        {/* Credits Card - Spans 5 cols */}
        <motion.div
          variants={itemVariants}
          onMouseEnter={() => setHoveredCard(0)}
          onMouseLeave={() => setHoveredCard(null)}
          className="md:col-span-5 glass-card p-8 flex flex-col justify-between relative overflow-hidden group min-h-[220px]"
        >
          {/* Radial Hover Gradient */}
          <div 
            className={`absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,_var(--tw-gradient-stops))] from-purple-500/20 via-transparent to-transparent transition-opacity duration-500 ${hoveredCard === 0 ? 'opacity-100' : 'opacity-0'}`} 
          />
          
          <div className="flex justify-between items-start relative z-10">
            <div className="w-14 h-14 rounded-2xl bg-[#13121A] border border-white/[0.05] flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform duration-500">
              <Zap className="w-7 h-7 text-purple-400" />
            </div>
            {isPro && (
              <span className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-semibold uppercase tracking-wider">
                Pro Active
              </span>
            )}
          </div>
          
          <div className="relative z-10 mt-6">
            <p className="text-neutral-400 font-medium mb-1">Available Credits</p>
            <div className="flex items-baseline gap-2">
              <h2 className="text-6xl font-bold text-white tracking-tighter">
                {credits}
              </h2>
              <span className="text-neutral-500 font-medium">/ {isPro ? '20' : '2'}</span>
            </div>
          </div>
        </motion.div>

        {/* Reels Card - Spans 4 cols */}
        <motion.div
          variants={itemVariants}
          onMouseEnter={() => setHoveredCard(1)}
          onMouseLeave={() => setHoveredCard(null)}
          className="md:col-span-4 glass-card p-8 flex flex-col justify-between relative overflow-hidden group min-h-[220px]"
        >
          <div 
            className={`absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,_var(--tw-gradient-stops))] from-blue-500/20 via-transparent to-transparent transition-opacity duration-500 ${hoveredCard === 1 ? 'opacity-100' : 'opacity-0'}`} 
          />
          
          <div className="w-14 h-14 rounded-2xl bg-[#13121A] border border-white/[0.05] flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform duration-500 relative z-10">
            <Video className="w-7 h-7 text-blue-400" />
          </div>
          
          <div className="relative z-10 mt-6">
            <p className="text-neutral-400 font-medium mb-1">Total Generated</p>
            <h2 className="text-5xl font-bold text-white tracking-tighter">
              {dbUser?.reelsGenerated || 0}
            </h2>
          </div>
        </motion.div>

        {/* Plan Card - Spans 3 cols */}
        <motion.div
          variants={itemVariants}
          onMouseEnter={() => setHoveredCard(2)}
          onMouseLeave={() => setHoveredCard(null)}
          className={`md:col-span-3 glass-card p-8 flex flex-col justify-between relative overflow-hidden group min-h-[220px] ${
            isPro ? "border-amber-500/30 shadow-[0_0_30px_rgba(245,158,11,0.1)]" : ""
          }`}
        >
          <div 
            className={`absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,_var(--tw-gradient-stops))] ${isPro ? 'from-amber-500/20' : 'from-white/10'} via-transparent to-transparent transition-opacity duration-500 ${hoveredCard === 2 ? 'opacity-100' : 'opacity-0'}`} 
          />
          
          <div className={`w-14 h-14 rounded-2xl bg-[#13121A] border border-white/[0.05] flex items-center justify-center shadow-inner group-hover:scale-110 transition-transform duration-500 relative z-10`}>
            <Crown className={`w-7 h-7 ${isPro ? "text-amber-400" : "text-neutral-500"}`} />
          </div>
          
          <div className="relative z-10 mt-6">
            <p className="text-neutral-400 font-medium mb-1">Current Plan</p>
            <h2 className={`text-4xl font-bold tracking-tighter ${isPro ? 'text-amber-400' : 'text-white'}`}>
              {isPro ? "PRO" : "FREE"}
            </h2>
            
            {!isPro && (
              <Link href="/pricing" className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-purple-400 hover:text-purple-300 transition-colors group/link">
                Upgrade <ArrowRight className="w-4 h-4 group-hover/link:translate-x-1 transition-transform" />
              </Link>
            )}
          </div>
        </motion.div>
      </motion.div>

      {/* Recent Reels Area */}
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="mt-12"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-white tracking-tight">Recent Generations</h3>
          <Link href="/dashboard/reels" className="text-sm font-medium text-neutral-400 hover:text-white transition-colors">
            View All
          </Link>
        </div>
        
        {recentReels.length === 0 ? (
          <div className="glass-panel rounded-3xl p-16 flex flex-col items-center justify-center text-center border-dashed border-2 border-white/[0.05]">
            <div className="w-20 h-20 rounded-full bg-white/[0.02] border border-white/[0.05] flex items-center justify-center mb-6 shadow-inner">
              <Video className="w-10 h-10 text-neutral-500" />
            </div>
            <h4 className="text-xl font-semibold text-white mb-2">Your canvas is empty</h4>
            <p className="text-neutral-400 max-w-md mb-8 leading-relaxed">
              Upload raw footage and let our multi-agent AI pipeline extract viral hooks and generate engaging captions.
            </p>
            <Link href="/dashboard/generate">
              <AnimatedButton variant="primary">
                <Sparkles className="w-5 h-5" />
                Create First Reel
              </AnimatedButton>
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentReels.map((reel) => (
              <div key={reel._id} className="glass-card overflow-hidden group hover:border-purple-500/30 transition-colors duration-300 h-full flex flex-col">
                <div className="aspect-video bg-[#0B0A10] relative flex items-center justify-center border-b border-white/[0.05]">
                  <video 
                    src={reel.reelUrl} 
                    className="w-full h-full object-cover"
                    controls
                    preload="metadata"
                  />
                  <span className="absolute top-3 right-3 z-20 px-2 py-1 rounded bg-black/50 backdrop-blur-md text-[10px] font-medium text-white/70 flex items-center gap-1 pointer-events-none">
                    <Calendar className="w-3 h-3" />
                    {new Date(reel.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <Link href="/dashboard/reels" className="p-5 flex-1 flex flex-col cursor-pointer hover:bg-white/[0.02] transition-colors">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-purple-400 mb-1 block">Viral Hook</span>
                  <h3 className="text-md font-bold text-white leading-snug line-clamp-2">"{reel.hook}"</h3>
                </Link>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
