"use client";
import { useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Video, LayoutDashboard, Film, FileVideo, Crown, LogOut, Sparkles } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/auth/firebase";
import toast from "react-hot-toast";
import { BILLING_PLANS } from "@/lib/billing/plans";

const MAX_FREE_REELS = BILLING_PLANS.FREE.credits;

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/generate", label: "Create Reel", icon: Film },
  { href: "/dashboard/reels", label: "My Reels", icon: FileVideo },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, dbUser, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // Auth guard — redirect to login if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [user, loading, router]);

  const handleLogout = async () => {
    await signOut(auth);
    router.push("/");
  };

  const handleConnectYouTube = async () => {
    if (!user) return;
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/auth/youtube", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json();
      if (!response.ok || typeof data.authorizationUrl !== "string") throw new Error(data.error || "Unable to connect YouTube");
      window.location.assign(data.authorizationUrl);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to connect YouTube");
    }
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-[#030303] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  const isPro = dbUser?.plan === "PRO";
  const reelsUsed = dbUser?.lifetimeFreeReelsUsed ?? 0;
  const freeProgress = Math.min((reelsUsed / MAX_FREE_REELS) * 100, 100);
  const displayName = dbUser?.name || user.displayName || user.email?.split("@")[0] || "Creator";
  const initials = displayName.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[#030303] text-white flex">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 border-r border-white/[0.04] bg-[#050505] flex-col flex-shrink-0 relative z-20">
        {/* Logo */}
        <div className="h-20 flex items-center px-6 border-b border-white/[0.04]">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-600 flex items-center justify-center shadow-[0_0_20px_rgba(139,92,246,0.3)]">
              <Video className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold tracking-tight text-lg text-white/90">ReelForge AI</span>
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-4 py-6 flex flex-col gap-2">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`relative flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 ${
                  isActive
                    ? "text-white bg-white/[0.03] shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                    : "text-white/50 hover:text-white/90 hover:bg-white/[0.02]"
                }`}
              >
                {isActive && (
                  <motion.div 
                    layoutId="active-nav"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-gradient-to-b from-violet-500 to-indigo-500 rounded-r-full shadow-[0_0_10px_rgba(139,92,246,0.5)]" 
                  />
                )}
                <Icon className={`w-4 h-4 ${isActive ? "text-violet-400" : ""}`} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="px-4 pb-4">
          <button onClick={handleConnectYouTube} className="w-full rounded-lg border border-white/10 px-4 py-2.5 text-left text-sm text-white/70 hover:bg-white/5">
            Connect YouTube account
          </button>
        </div>

        {/* Credit widget */}
        <div className="px-4 pb-4">
          <div className="p-5 rounded-2xl bg-[#0A0A0A] border border-white/[0.04] relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-br from-violet-500/10 to-indigo-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
            
            <div className="flex items-center gap-2 mb-4 relative z-10">
              <Crown className={`w-4 h-4 ${isPro ? "text-amber-400" : "text-violet-400"}`} />
              <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
                {isPro ? "Pro Plan" : "Free Plan"}
              </span>
            </div>
            {!isPro && (
              <div className="relative z-10">
                <div className="flex justify-between text-xs text-white/50 mb-2">
                  <span>Reels used</span>
                  <span className="font-mono">{reelsUsed} / {MAX_FREE_REELS}</span>
                </div>
                <div className="h-1.5 w-full bg-white/[0.05] rounded-full overflow-hidden mb-4">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${freeProgress}%` }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 rounded-full"
                  />
                </div>
                <Link
                  href="/pricing"
                  className="block text-center text-xs font-medium py-2.5 rounded-xl bg-white text-black hover:bg-white/90 transition-colors shadow-[0_0_15px_rgba(255,255,255,0.1)]"
                >
                  Upgrade to Pro
                </Link>
              </div>
            )}
            {isPro && (
              <div className="flex items-center gap-2 text-xs text-amber-300 relative z-10">
                <Sparkles className="w-3 h-3" />
                <span>{dbUser?.credits ?? 0} credits available</span>
              </div>
            )}
          </div>
        </div>

        {/* User / Logout */}
        <div className="px-4 pb-6 pt-4 border-t border-white/[0.04] space-y-2">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-violet-500/20 to-indigo-500/20 border border-violet-500/30 flex items-center justify-center text-violet-300 text-sm font-semibold flex-shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium text-white/90 truncate">{displayName}</p>
              <p className="text-xs text-white/40 truncate">{user.email}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-red-400/80 hover:bg-red-500/10 hover:text-red-400 transition-colors text-sm font-medium"
          >
            <LogOut className="w-4 h-4" />
            Log Out
          </button>
        </div>
      </aside>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-white/10 bg-[#050505]/95 backdrop-blur md:hidden" aria-label="Dashboard navigation">
        {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className={`flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] ${pathname === href ? "text-violet-300" : "text-white/50"}`}>
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        ))}
        <button onClick={handleLogout} className="flex min-h-14 flex-col items-center justify-center gap-1 text-[10px] text-red-300/80">
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </nav>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 relative">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(139,92,246,0.05),transparent_50%)] pointer-events-none" />
        <div className="flex-1 p-5 pb-24 md:p-8 lg:p-10 overflow-y-auto relative z-10">
          {children}
        </div>
      </main>
    </div>
  );
}
