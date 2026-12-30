"use client";

import React, { useEffect, useState } from "react";
import { Video, Loader2, Calendar, Copy, Check, ExternalLink, Sparkles, Share2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import toast from "react-hot-toast";
import type { ReelView } from "@/lib/types/reel";

export default function MyReelsPage() {
  const { user } = useAuth();
  const [reels, setReels] = useState<ReelView[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sharingId, setSharingId] = useState<string | null>(null);

  useEffect(() => {
    async function fetchReels() {
      if (!user) return;
      try {
        const token = await user.getIdToken();
        const res = await axios.get("/api/reels", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setReels(res.data.reels || []);
        setNextCursor(res.data.nextCursor || null);
      } catch (err) {
        console.error("Failed to fetch reels", err);
      } finally {
        setLoading(false);
      }
    }
    fetchReels();
  }, [user]);

  const loadMore = async () => {
    if (!user || !nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const token = await user.getIdToken();
      const res = await axios.get("/api/reels", {
        params: { cursor: nextCursor },
        headers: { Authorization: `Bearer ${token}` },
      });
      setReels((current) => [...current, ...(res.data.reels || [])]);
      setNextCursor(res.data.nextCursor || null);
    } catch (error) {
      console.error("Failed to load more reels", error);
      toast.error("Unable to load more reels.");
    } finally {
      setLoadingMore(false);
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Caption copied!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const createShareLink = async (reelId: string) => {
    if (!user || sharingId) return;
    setSharingId(reelId);
    try {
      const token = await user.getIdToken();
      const response = await axios.post(`/api/reels/${reelId}/share`, {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      await navigator.clipboard.writeText(response.data.shareUrl);
      toast.success("30-day preview link copied.");
    } catch (error) {
      console.error("Unable to create preview link", error);
      toast.error("Unable to create preview link.");
    } finally {
      setSharingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="w-8 h-8 text-violet-500 animate-spin" />
      </div>
    );
  }

  if (reels.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-8">
        <div className="w-16 h-16 rounded-2xl bg-white/[0.02] border border-white/[0.05] flex items-center justify-center mb-6">
          <Video className="w-8 h-8 text-white/30" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2 tracking-tight">No Reels Yet</h2>
        <p className="text-white/40 max-w-sm mb-8 text-sm leading-relaxed">
          You haven&apos;t generated any reels yet. Head over to the Create tab to transform your first video!
        </p>
        <Link href="/dashboard/generate">
          <button className="px-8 py-3.5 rounded-full bg-white text-black font-medium text-sm hover:bg-white/90 transition-all shadow-[0_0_20px_rgba(255,255,255,0.15)]">
            Create Your First Reel
          </button>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white tracking-tight mb-2">My Reels</h1>
        <p className="text-white/50 text-sm">Manage, preview, and copy captions for your generated viral shorts.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {reels.map((reel, idx) => (
            <motion.div
              key={reel._id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.08, duration: 0.4 }}
              className="glass-panel-premium rounded-2xl overflow-hidden group hover:border-violet-500/30 transition-all duration-300 flex flex-col"
            >
              {/* Video Player */}
              <div className="aspect-[9/16] bg-black relative flex items-center justify-center border-b border-white/[0.04] overflow-hidden">
                <video 
                  src={reel.videoUrl}
                  className="w-full h-full object-cover"
                  controls
                  preload="metadata"
                />
                <span className="absolute top-3 right-3 z-20 px-2.5 py-1 rounded-md bg-black/60 backdrop-blur-md text-[11px] font-medium text-white/70 flex items-center gap-1.5 pointer-events-none border border-white/[0.06]">
                  <Calendar className="w-3 h-3 text-violet-400" />
                  {new Date(reel.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div className="p-5 flex flex-col flex-1 gap-4">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-violet-400 mb-1 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    Viral Hook
                  </span>
                  <h3 className="text-base font-semibold text-white/90 leading-snug">&ldquo;{reel.hook}&rdquo;</h3>
                  {reel.isFallback && (
                    <p className="mt-2 text-xs text-amber-300" role="status">
                      Basic fallback output. {reel.fallbackReason || "AI analysis was unavailable."}
                    </p>
                  )}
                </div>

                <div className="flex-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-white/40 mb-1 block">Caption & Tags</span>
                  <p className="text-xs text-white/60 mb-2 line-clamp-3 font-light leading-relaxed">
                    {reel.caption}
                  </p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {reel.hashtags?.map((tag: string, i: number) => (
                      <span key={i} className="text-[11px] px-2 py-0.5 rounded-md bg-white/[0.03] text-violet-300 border border-white/[0.05]">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-white/[0.04] flex gap-2">
                  <button 
                    onClick={() => copyToClipboard(`${reel.hook}\n\n${reel.caption}\n\n${reel.hashtags?.join(" ")}`, reel._id)}
                    className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-white transition-colors"
                  >
                    {copiedId === reel._id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-white/50" />}
                    {copiedId === reel._id ? "Copied!" : "Copy Caption"}
                  </button>
                  <a 
                    href={reel.videoUrl}
                    target="_blank" 
                    rel="noreferrer"
                    className="flex items-center justify-center w-10 h-10 rounded-xl bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    type="button"
                    onClick={() => createShareLink(reel._id)}
                    disabled={sharingId !== null}
                    aria-label="Create share preview link"
                    title="Create 30-day share link"
                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.04] text-white/60 transition-colors hover:bg-white/[0.08] disabled:opacity-50"
                  >
                    <Share2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
      {nextCursor && (
        <div className="flex justify-center">
          <button onClick={loadMore} disabled={loadingMore} className="rounded-lg border border-white/10 px-5 py-2.5 text-sm text-white/80 hover:bg-white/5 disabled:opacity-50">
            {loadingMore ? "Loading..." : "Load more reels"}
          </button>
        </div>
      )}
    </div>
  );
}

