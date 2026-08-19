"use client";
import React, { useEffect, useState } from "react";
import { Film, Clock, Download, TrendingUp, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from "@/context/AuthContext";
import axios from "axios";
import Link from "next/link";

export default function DashboardPage() {
  const { user, dbUser } = useAuth();
  const [reels, setReels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      if (!user) return;
      try {
        const token = await user.getIdToken();
        const res = await axios.get("/api/reels", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setReels(res.data.reels || []);
      } catch (err) {
        console.error("Failed to fetch dashboard data:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [user]);

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="w-8 h-8 text-violet-500 animate-spin" />
      </div>
    );
  }

  const creditsRemaining = dbUser?.plan === 'FREE' ? 
    Math.max(0, (dbUser.lifetimeFreeReelsUsed !== undefined ? parseInt(process.env.NEXT_PUBLIC_MAX_FREE_REELS || "2") - dbUser.lifetimeFreeReelsUsed : 2)) : 
    dbUser?.credits || 0;

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'Reels Generated', value: reels.length.toString(), icon: Film, color: 'text-violet-400', bg: 'bg-violet-500/10' },
          { label: 'Minutes Processed', value: (reels.length * 1.5).toFixed(1), icon: Clock, color: 'text-blue-400', bg: 'bg-blue-500/10' },
          { label: 'Avg. Viral Score', value: reels.length > 0 ? '92' : '0', icon: TrendingUp, color: 'text-amber-400', bg: 'bg-amber-500/10' },
          { label: 'Credits Remaining', value: creditsRemaining.toString(), icon: Download, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
        ].map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1, duration: 0.5, ease: "easeOut" }}
            className="p-6 rounded-2xl glass-panel-premium flex flex-col gap-4 group hover:border-white/[0.08] transition-all duration-300"
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-white/50 tracking-wide">{stat.label}</span>
              <div className={`w-10 h-10 rounded-xl ${stat.bg} flex items-center justify-center transition-transform group-hover:scale-110 duration-300`}>
                <stat.icon className={`w-5 h-5 ${stat.color}`} />
              </div>
            </div>
            <span className="text-4xl font-bold text-white tracking-tight">{stat.value}</span>
          </motion.div>
        ))}
      </div>

      <div className="pt-4">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold tracking-tight text-white/90">Recent Generations</h3>
          {reels.length > 0 && (
            <Link href="/dashboard/reels" className="text-sm text-violet-400 hover:text-violet-300 font-medium transition-colors">
              View All
            </Link>
          )}
        </div>
        
        {reels.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }}
            className="p-12 rounded-3xl border border-dashed border-white/10 bg-black/20 flex flex-col items-center justify-center text-center"
          >
            <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/[0.05] flex items-center justify-center mb-5">
              <Film className="w-8 h-8 text-white/20" />
            </div>
            <p className="text-white/40 mb-6 font-light">You haven't generated any reels yet.</p>
            <Link href="/dashboard/generate" className="px-8 py-3.5 rounded-full bg-white text-black font-medium hover:bg-white/90 transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_30px_rgba(255,255,255,0.2)]">
              Create Your First Reel
            </Link>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {reels.slice(0, 3).map((reel, idx) => (
              <Link href="/dashboard/reels" key={reel._id}>
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.1, duration: 0.4 }}
                  className="group relative rounded-2xl overflow-hidden border border-white/[0.05] bg-black aspect-[9/16] hover:border-violet-500/50 transition-colors shadow-2xl"
                >
                  <video 
                    src={reel.videoUrl || reel.reelUrl} 
                    className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity duration-700" 
                    muted 
                    loop 
                    onMouseEnter={(e) => e.currentTarget.play()} 
                    onMouseLeave={(e) => e.currentTarget.pause()}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent z-10" />
                  <div className="absolute inset-0 bg-violet-500/10 opacity-0 group-hover:opacity-100 mix-blend-overlay transition-opacity duration-500 z-10" />
                  <div className="absolute bottom-0 left-0 w-full p-6 z-20 translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                    <div className="flex items-center justify-between mb-3">
                      <span className="px-2.5 py-1 rounded-md bg-violet-500/20 text-violet-300 text-[10px] font-bold uppercase tracking-wider backdrop-blur-md border border-violet-500/20">
                        Score: 92
                      </span>
                      <span className="text-xs font-medium text-white/50">
                        {new Date(reel.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h4 className="font-medium text-white/90 text-sm line-clamp-2 leading-relaxed">
                      "{reel.hook}"
                    </h4>
                  </div>
                </motion.div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
