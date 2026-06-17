"use client";

import React, { useEffect, useState } from "react";
import { Video, Loader2, Calendar, Hash, Copy, Check, ExternalLink, Play } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import AnimatedButton from "@/components/AnimatedButton";
import Link from "next/link";
import toast from "react-hot-toast";

export default function MyReelsPage() {
  const { user } = useAuth();
  const [reels, setReels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchReels() {
      if (!user) return;
      try {
        const token = await user.getIdToken();
        const res = await axios.get("/api/reels", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setReels(res.data.reels);
      } catch (err) {
        console.error("Failed to fetch reels", err);
      } finally {
        setLoading(false);
      }
    }
    fetchReels();
  }, [user]);

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Caption copied!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
      </div>
    );
  }

  if (reels.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <div className="w-20 h-20 rounded-full bg-[#13121A] border border-white/[0.05] flex items-center justify-center mb-6 shadow-inner">
          <Video className="w-10 h-10 text-neutral-500" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2 tracking-tight">No Reels Yet</h2>
        <p className="text-neutral-400 max-w-sm mb-8 leading-relaxed">
          You haven&apos;t generated any reels yet. Go to the Generate tab to create your first viral short!
        </p>
        <Link href="/dashboard/generate">
          <AnimatedButton variant="primary">
            Create First Reel
          </AnimatedButton>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">My Reels</h1>
        <p className="text-neutral-400">Manage and view your generated viral content.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        <AnimatePresence>
          {reels.map((reel, idx) => (
            <motion.div
              key={reel._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
              className="glass-card overflow-hidden group hover:border-purple-500/30 transition-colors duration-300 flex flex-col"
            >
              {/* Video Player */}
              <div className="aspect-video bg-[#0B0A10] relative flex items-center justify-center border-b border-white/[0.05] group/video overflow-hidden">
                <video 
                  src={reel.reelUrl} 
                  className="w-full h-full object-cover"
                  controls
                  preload="metadata"
                />
                <span className="absolute top-3 right-3 z-20 px-2 py-1 rounded bg-black/50 backdrop-blur-md text-xs font-medium text-white/70 flex items-center gap-1 pointer-events-none">
                  <Calendar className="w-3 h-3" />
                  {new Date(reel.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div className="p-6 flex flex-col flex-1">
                <div className="mb-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-purple-400 mb-1 block">Viral Hook</span>
                  <h3 className="text-lg font-bold text-white leading-snug">"{reel.hook}"</h3>
                </div>

                <div className="mb-6 flex-1">
                  <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 mb-1 block">Caption & Tags</span>
                  <p className="text-sm text-neutral-300 mb-2 line-clamp-3">
                    {reel.caption}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {reel.hashtags?.map((tag: string, i: number) => (
                      <span key={i} className="text-xs px-2 py-1 rounded-md bg-white/[0.03] text-blue-300 border border-white/[0.05]">
                        {tag}
                      </span>
                    ))}
                    {reel.emojis?.map((emoji: string, i: number) => (
                      <span key={`e-${i}`} className="text-xs">{emoji}</span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/[0.05] flex gap-3">
                  <button 
                    onClick={() => copyToClipboard(`${reel.hook}\n\n${reel.caption}\n\n${reel.hashtags?.join(" ")}`, reel._id)}
                    className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] text-sm font-medium text-white transition-colors"
                  >
                    {copiedId === reel._id ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-neutral-400" />}
                    {copiedId === reel._id ? "Copied!" : "Copy Text"}
                  </button>
                  <a 
                    href={reel.reelUrl} 
                    target="_blank" 
                    rel="noreferrer"
                    className="flex items-center justify-center w-10 h-10 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-400 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

