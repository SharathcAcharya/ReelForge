"use client";

import React, { useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
import { GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { motion } from "framer-motion";
import { Sparkles, Video, Crown, Zap, Play } from "lucide-react";
import AnimatedButton from "@/components/AnimatedButton";
import toast from "react-hot-toast";

export default function Home() {
  const { user, loading } = useAuth();
  const router = useRouter();
  
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      router.push("/dashboard");
    }
  }, [user, loading, router]);

  const handleGoogleLogin = async () => {
    try {
      setAuthLoading(true);
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      toast.success("Successfully logged in!");
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Failed to login with Google");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    
    try {
      setAuthLoading(true);
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
        toast.success("Successfully logged in!");
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
        toast.success("Account created successfully!");
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error.message || "Authentication failed");
    } finally {
      setAuthLoading(false);
    }
  };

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

  return (
    <div className="min-h-screen flex items-stretch relative overflow-hidden bg-[#0B0A10]">
      {/* Left Side - Visual Presentation */}
      <div className="hidden lg:flex flex-1 relative items-center justify-center overflow-hidden border-r border-white/[0.05]">
        {/* Dynamic Background Gradients */}
        <div className="absolute top-0 -left-1/4 w-[150%] h-full bg-[radial-gradient(ellipse_at_top_left,_var(--tw-gradient-stops))] from-purple-900/20 via-[#0B0A10] to-[#0B0A10] pointer-events-none" />
        <div className="absolute bottom-0 -right-1/4 w-[100%] h-[100%] bg-[radial-gradient(ellipse_at_bottom_right,_var(--tw-gradient-stops))] from-indigo-900/20 via-transparent to-transparent pointer-events-none" />
        
        <div className="relative z-10 w-full max-w-2xl px-12">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass-panel mb-8 border border-white/10 shadow-[0_0_20px_rgba(139,92,246,0.15)]">
              <Sparkles className="w-4 h-4 text-purple-400" />
              <span className="text-sm font-medium text-purple-200">The Future of Content Creation</span>
            </div>
            
            <h1 className="text-5xl xl:text-7xl font-bold text-white mb-6 tracking-tight leading-[1.1]">
              Forge Viral <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-indigo-400 to-blue-400 animate-pulse-slow">
                Shorts with AI
              </span>
            </h1>
            
            <p className="text-xl text-neutral-400 mb-12 leading-relaxed max-w-lg">
              Upload raw footage. Our multi-agent AI pipeline extracts viral hooks, generates captions, and perfectly formats it for TikTok & Reels in seconds.
            </p>
          </motion.div>

          {/* Floating UI Elements Showcase */}
          <div className="relative h-[300px] w-full mt-12">
            <motion.div
              animate={{ y: [0, -15, 0] }}
              transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
              className="absolute top-0 left-0 w-64 glass-card p-6 z-20"
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                  <Video className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">Llama 3.3 70B</div>
                  <div className="text-xs text-neutral-400">Caption Generation</div>
                </div>
              </div>
              <div className="w-full h-2 bg-[#13121A] rounded-full overflow-hidden">
                <div className="w-3/4 h-full bg-gradient-to-r from-blue-500 to-purple-500 rounded-full" />
              </div>
            </motion.div>

            <motion.div
              animate={{ y: [0, 20, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1 }}
              className="absolute bottom-10 right-0 w-72 glass-card p-6 z-10 border-purple-500/20"
            >
              <div className="flex items-center gap-4 mb-3">
                <div className="w-10 h-10 rounded-full bg-purple-500/20 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">Viral Hook Detected</div>
                  <div className="text-xs text-purple-300">Retention Score: 98%</div>
                </div>
              </div>
              <p className="text-sm text-neutral-300 italic">"This one secret will change how you code forever..."</p>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Right Side - Auth Form */}
      <div className="flex-1 flex items-center justify-center p-8 lg:p-12 relative z-10">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="w-full max-w-[420px]"
        >
          <div className="lg:hidden text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600 to-blue-500 mb-6 shadow-[0_0_30px_rgba(139,92,246,0.3)]">
              <Sparkles className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-4xl font-bold text-white mb-3 tracking-tight">ReelForge AI</h1>
          </div>

          <div className="glass-card p-8 sm:p-10 relative overflow-hidden">
            {/* Inner glow */}
            <div className="absolute -top-20 -right-20 w-40 h-40 bg-purple-500/20 blur-[50px] rounded-full pointer-events-none" />
            
            <h2 className="text-3xl font-bold text-white mb-2 tracking-tight">
              {isLogin ? "Welcome Back" : "Create Account"}
            </h2>
            <p className="text-neutral-400 mb-8">
              {isLogin ? "Enter your details to access your dashboard." : "Start your journey with 2 free viral reels."}
            </p>

            <form onSubmit={handleEmailAuth} className="space-y-5 mb-8">
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-2">Email address</label>
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-[#0B0A10]/50 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder:text-neutral-600 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all shadow-inner"
                  placeholder="name@company.com"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-300 mb-2">Password</label>
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-[#0B0A10]/50 border border-white/10 rounded-xl px-4 py-3.5 text-white placeholder:text-neutral-600 focus:outline-none focus:ring-2 focus:ring-purple-500/50 focus:border-purple-500/50 transition-all shadow-inner"
                  placeholder="••••••••"
                  required
                />
              </div>
              <AnimatedButton 
                type="submit" 
                className="w-full mt-4 py-4"
                isLoading={authLoading}
              >
                {isLogin ? "Sign In to Workspace" : "Start For Free"}
              </AnimatedButton>
            </form>

            <div className="relative mb-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/[0.08]"></div>
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-[#181622] text-neutral-500">or continue with</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={authLoading}
              className="w-full flex items-center justify-center gap-3 bg-white/[0.03] border border-white/[0.08] text-white font-medium rounded-xl px-4 py-3.5 hover:bg-white/[0.08] transition-all disabled:opacity-50 group"
            >
              <svg className="w-5 h-5 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
              Google
            </button>

            <div className="mt-8 text-center">
              <button 
                onClick={() => setIsLogin(!isLogin)}
                className="text-neutral-400 hover:text-white transition-colors text-sm font-medium"
              >
                {isLogin ? "Don't have an account? " : "Already have an account? "}
                <span className="text-purple-400">{isLogin ? "Sign up" : "Sign in"}</span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
