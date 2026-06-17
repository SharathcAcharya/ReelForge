"use client";

import React, { useState } from "react";
import UploadBox from "@/components/UploadBox";
import AnimatedButton from "@/components/AnimatedButton";
import { Sparkles, Loader2, Bot, Wand2, FileText, Film } from "lucide-react";
import toast from "react-hot-toast";
import axios from "axios";
import { useAuth } from "@/context/AuthContext";
import PremiumModal from "@/components/PremiumModal";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";

const GENERATION_STEPS = [
  { id: 1, label: "Extracting Audio (Whisper)", icon: FileText },
  { id: 2, label: "Analyzing Viral Moments (DeepSeek)", icon: Bot },
  { id: 3, label: "Writing Captions (Llama 3.3)", icon: Wand2 },
  { id: 4, label: "Rendering Final Reel (FFmpeg)", icon: Film },
];

export default function GeneratePage() {
  const { user, dbUser } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStepId, setCurrentStepId] = useState<number>(0);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [modalMessage, setModalMessage] = useState("");
  const router = useRouter();

  const handleGenerate = async () => {
    if (!file || !user) return;

    try {
      setIsGenerating(true);
      setCurrentStepId(1);
      const token = await user.getIdToken();

      const formData = new FormData();
      formData.append("file", file);

      // Mock progress visualizer
      setTimeout(() => setCurrentStepId(2), 2500);
      setTimeout(() => setCurrentStepId(3), 5000);
      setTimeout(() => setCurrentStepId(4), 8000);

      const res = await axios.post("/api/reels/generate", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      toast.success("Reel generated successfully!");
      // router.push("/dashboard/reels");
    } catch (error: any) {
      console.error(error);
      if (error.response?.status === 403) {
        setModalMessage(error.response.data.reason || "Credit limit reached.");
        setShowPremiumModal(true);
      } else {
        toast.error(error.response?.data?.error || "Failed to generate reel");
      }
    } finally {
      setIsGenerating(false);
      setCurrentStepId(0);
    }
  };

  return (
    <>
      <PremiumModal 
        isOpen={showPremiumModal} 
        onClose={() => setShowPremiumModal(false)} 
        message={modalMessage}
      />
      
      <div className="max-w-4xl mx-auto py-4">
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-10 text-center"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#13121A] border border-white/[0.05] mb-6 shadow-inner">
            <Sparkles className="w-8 h-8 text-purple-400" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight">Create New Reel</h1>
          <p className="text-neutral-400 text-lg max-w-2xl mx-auto">
            Upload your raw video and let our multi-agent AI pipeline extract the most viral moments automatically.
          </p>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-6 md:p-10 relative overflow-hidden"
        >
          {/* Subtle background glow */}
          <div className="absolute -top-40 -right-40 w-96 h-96 bg-purple-600/10 rounded-full blur-[100px] pointer-events-none" />
          <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-blue-600/10 rounded-full blur-[100px] pointer-events-none" />

          <div className="relative z-10">
            <UploadBox onFileSelect={setFile} />

            <AnimatePresence mode="wait">
              {isGenerating ? (
                <motion.div
                  key="generating"
                  initial={{ opacity: 0, height: 0, y: 20 }}
                  animate={{ opacity: 1, height: "auto", y: 0 }}
                  exit={{ opacity: 0, height: 0, y: -20 }}
                  className="mt-10 overflow-hidden"
                >
                  <div className="p-8 rounded-3xl bg-[#0B0A10]/60 border border-purple-500/20 backdrop-blur-md relative overflow-hidden">
                    {/* Animated background scanline */}
                    <motion.div 
                      animate={{ y: ["-100%", "200%"] }}
                      transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                      className="absolute inset-x-0 h-1/2 bg-gradient-to-b from-transparent via-purple-500/10 to-transparent pointer-events-none z-0"
                    />

                    <div className="relative z-10 flex flex-col items-center">
                      <div className="relative mb-8">
                        <div className="absolute inset-0 bg-purple-500/20 rounded-full blur-xl animate-pulse" />
                        <div className="w-16 h-16 rounded-full bg-[#13121A] border border-purple-500/30 flex items-center justify-center relative">
                          <Loader2 className="w-8 h-8 text-purple-400 animate-spin" />
                        </div>
                      </div>
                      
                      <h3 className="text-2xl font-bold text-white mb-8 tracking-tight">AI Pipeline Active</h3>
                      
                      <div className="w-full max-w-md space-y-4">
                        {GENERATION_STEPS.map((step) => {
                          const isActive = currentStepId === step.id;
                          const isPast = currentStepId > step.id;
                          const Icon = step.icon;
                          
                          return (
                            <div 
                              key={step.id} 
                              className={`flex items-center gap-4 p-4 rounded-2xl transition-all duration-500 ${
                                isActive ? "bg-purple-500/10 border border-purple-500/20 shadow-[0_0_15px_rgba(139,92,246,0.1)]" : 
                                isPast ? "bg-white/[0.02] border border-white/[0.05]" : "opacity-40"
                              }`}
                            >
                              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                                isActive ? "bg-purple-500/20 text-purple-400" : 
                                isPast ? "bg-green-500/20 text-green-400" : "bg-neutral-800 text-neutral-500"
                              }`}>
                                <Icon className="w-5 h-5" />
                              </div>
                              <span className={`font-medium ${isActive ? "text-purple-300" : isPast ? "text-neutral-300" : "text-neutral-500"}`}>
                                {step.label}
                              </span>
                              {isActive && (
                                <span className="ml-auto flex h-3 w-3 relative">
                                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-purple-400 opacity-75"></span>
                                  <span className="relative inline-flex rounded-full h-3 w-3 bg-purple-500"></span>
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="mt-10 flex justify-end"
                >
                  <AnimatedButton
                    onClick={handleGenerate}
                    disabled={!file}
                    isLoading={isGenerating}
                    className="w-full md:w-auto text-lg px-10 py-4 shadow-[0_0_40px_rgba(139,92,246,0.2)]"
                  >
                    <Sparkles className="w-6 h-6" />
                    Forge Reel (1 Credit)
                  </AnimatedButton>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </>
  );
}
