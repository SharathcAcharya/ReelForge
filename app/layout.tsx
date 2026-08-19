import type { Metadata } from "next";
import { Outfit } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";
import { Toaster } from "react-hot-toast";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ReelForge AI - Premium AI Reels Generator",
  description: "Generate viral reels and shorts with the power of advanced AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${outfit.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#030303] text-neutral-50 selection:bg-purple-500/20 font-sans relative">
        <div className="absolute inset-0 bg-grid-premium pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#030303] via-[#030303]/80 to-transparent pointer-events-none" />
        <div className="relative z-10 flex-1 flex flex-col h-full">
          <AuthProvider>
            {children}
            <Toaster position="top-center" toastOptions={{
              className: '!bg-[#0A0A0A] !text-white !border !border-white/[0.04] !shadow-2xl',
            }} />
          </AuthProvider>
        </div>
      </body>
    </html>
  );
}
