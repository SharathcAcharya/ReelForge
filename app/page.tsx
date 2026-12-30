"use client";
import Link from 'next/link';
import { ArrowRight, Video, Sparkles, Scissors, Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { BILLING_PLANS } from "@/lib/billing/plans";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#030303] text-white font-sans selection:bg-purple-500/20">
      <nav className="fixed top-0 w-full z-50 border-b border-white/[0.04] bg-black/40 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center neon-glow-premium">
              <Video className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight text-white/90">ReelForge AI</span>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/pricing" className="text-sm font-medium text-white/60 hover:text-white transition-colors">Pricing</Link>
            <Link href="/login" className="text-sm font-medium px-5 py-2 rounded-full bg-white text-black hover:bg-white/90 transition-all shadow-[0_0_20px_rgba(255,255,255,0.15)]">
              Sign In
            </Link>
          </div>
        </div>
      </nav>

      <main className="pt-40 pb-24 px-6 relative">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-violet-600/20 rounded-full blur-[120px] pointer-events-none" />
        
        <div className="max-w-5xl mx-auto text-center space-y-10 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-panel-premium text-violet-300 text-sm font-medium"
          >
            <Sparkles className="w-4 h-4" />
            <span>ReelForge 2.0 is now live</span>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
            className="text-5xl md:text-7xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-b from-white via-white/90 to-white/30 pb-2"
          >
            Turn Long Videos Into <br className="hidden md:block" />
            <span className="neon-text-premium text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-indigo-400">Scroll-Stopping Shorts.</span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="text-lg md:text-xl text-white/50 max-w-2xl mx-auto leading-relaxed font-light"
          >
            Upload a video to find a candidate moment, center-crop it for vertical viewing, and generate caption suggestions when AI services are available.
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
          >
            <Link href="/login" className="w-full sm:w-auto px-8 py-4 rounded-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white font-medium hover:opacity-90 transition-all flex items-center justify-center gap-2 group shadow-[0_0_30px_rgba(139,92,246,0.3)] hover:shadow-[0_0_40px_rgba(139,92,246,0.5)]">
              Create {BILLING_PLANS.FREE.credits} Free Reels
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link href="#demo" className="w-full sm:w-auto px-8 py-4 rounded-full glass-premium text-white/80 font-medium hover:text-white hover:bg-white/[0.05] transition-all flex items-center justify-center">
              See How It Works
            </Link>
          </motion.div>
        </div>
      </main>

      <section className="py-24 bg-gradient-to-b from-black/0 to-black/40 border-t border-white/[0.02] px-6 relative">
        <div className="max-w-7xl mx-auto relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <motion.div 
              whileHover={{ y: -5 }}
              transition={{ duration: 0.3 }}
              className="p-8 glass-card-premium flex flex-col gap-5 group"
            >
              <div className="w-12 h-12 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center group-hover:bg-violet-500/20 transition-colors">
                <Scissors className="w-6 h-6 text-violet-400" />
              </div>
              <h3 className="text-xl font-medium text-white/90 tracking-tight">AI Viral Moment Detection</h3>
              <p className="text-white/50 text-sm leading-relaxed font-light">Our advanced AI analyzes your transcript to find high-retention clips based on emotional intensity and curiosity.</p>
            </motion.div>
            
            <motion.div 
              whileHover={{ y: -5 }}
              transition={{ duration: 0.3 }}
              className="p-8 glass-card-premium flex flex-col gap-5 group"
            >
              <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center group-hover:bg-blue-500/20 transition-colors">
                <Zap className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-xl font-medium text-white/90 tracking-tight">Auto 9:16 Reframing</h3>
              <p className="text-white/50 text-sm leading-relaxed font-light">Never worry about aspect ratios. ReelForge intelligently center-crops and tracks subjects for mobile-perfect vertical video.</p>
            </motion.div>
            
            <motion.div 
              whileHover={{ y: -5 }}
              transition={{ duration: 0.3 }}
              className="p-8 glass-card-premium flex flex-col gap-5 group"
            >
              <div className="w-12 h-12 rounded-xl bg-fuchsia-500/10 border border-fuchsia-500/20 flex items-center justify-center group-hover:bg-fuchsia-500/20 transition-colors">
                <Sparkles className="w-6 h-6 text-fuchsia-400" />
              </div>
              <h3 className="text-xl font-medium text-white/90 tracking-tight">Viral Hook Generation</h3>
              <p className="text-white/50 text-sm leading-relaxed font-light">Get multiple hook options, CTA suggestions, and optimized hashtags generated instantly by our premium language models.</p>
            </motion.div>
          </div>
        </div>
      </section>
    </div>
  );
}
