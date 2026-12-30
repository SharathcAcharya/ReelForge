"use client";
import { useState, useRef } from "react";
import { UploadCloud, FileVideo, Sparkles, CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { EXPORT_PRESETS, type ExportPresetId } from "@/lib/video/exportPresets";
import { CAPTION_TEMPLATES, HOOK_TEMPLATES, type CaptionTemplateId, type HookTemplateId } from "@/lib/ai/templates";
import { BILLING_PLANS } from "@/lib/billing/plans";

const STAGES = [
  { key: "UPLOAD", label: "Uploading video to cloud" },
  { key: "TRANSCRIPTION", label: "Extracting audio & transcribing" },
  { key: "ANALYSIS", label: "Optional transcript analysis" },
  { key: "CLIP_SELECTION", label: "Selecting a clip or fallback interval" },
  { key: "REFRAMING", label: "Center-cropping to vertical 9:16" },
  { key: "CAPTIONS", label: "Preparing word captions when available" },
  { key: "RENDERING", label: "Rendering final video & audio mix" },
  { key: "COMPLETED", label: "Done!" },
];

export default function GeneratePage() {
  const { user, dbUser, refreshDbUser } = useAuth();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [exportPreset, setExportPreset] = useState<ExportPresetId>("REELS_9_16");
  const [watermarkOnExport, setWatermarkOnExport] = useState(true);
  const [hookTemplate, setHookTemplate] = useState<HookTemplateId>("BALANCED");
  const [captionTemplate, setCaptionTemplate] = useState<CaptionTemplateId>("SUMMARY");
  const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "processing" | "error">("idle");
  const [currentStage, setCurrentStage] = useState<string>("UPLOAD");
  const [errorMsg, setErrorMsg] = useState("");

  // Check free limit before accepting a file
  const checkCredits = () => {
    if (!dbUser) return false;
    if (dbUser.plan === "FREE" && (dbUser.lifetimeFreeReelsUsed || 0) >= BILLING_PLANS.FREE.credits) {
      toast.error("You've used all free reels. Choose a credit pack to continue.");
      router.push("/pricing");
      return false;
    }
    return true;
  };

  const handleFile = (file: File) => {
    if (!checkCredits()) return;
    const allowed = ["video/mp4", "video/mov", "video/quicktime", "video/webm", "video/avi"];
    if (!allowed.includes(file.type)) {
      toast.error("Invalid file type. Please upload an MP4, MOV, or WebM video.");
      return;
    }
    const maxMB = 200;
    if (file.size > maxMB * 1024 * 1024) {
      toast.error(`File too large. Max ${maxMB}MB allowed.`);
      return;
    }
    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile || !user) return;
    setUploadStatus("uploading");
    setCurrentStage("UPLOAD");

    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/videos/upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": selectedFile.type,
          "X-Upload-Size": String(selectedFile.size),
          "X-Export-Preset": exportPreset,
          "X-Watermark": String(watermarkOnExport),
          "X-Hook-Template": hookTemplate,
          "X-Caption-Template": captionTemplate,
        },
        body: selectedFile,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");

      setUploadStatus("processing");
      setCurrentStage("TRANSCRIPTION");
      toast.success("Video uploaded! AI processing has started.");

      // Poll job status every 2.5 seconds
      const poll = setInterval(async () => {
        try {
          const freshToken = await user.getIdToken();
          const statusRes = await fetch(`/api/jobs/${data.jobId}`, {
            headers: { Authorization: `Bearer ${freshToken}` },
          });
          
          if (!statusRes.ok) {
            return;
          }

          const statusData = await statusRes.json();
          if (statusData.currentStage) {
            setCurrentStage(statusData.currentStage);
          }

          if (statusData.status === "COMPLETED") {
            clearInterval(poll);
            await refreshDbUser();
            toast.success("Your reel is ready! 🎉");
            router.push("/dashboard/reels");
          } else if (statusData.status === "FAILED") {
            clearInterval(poll);
            setUploadStatus("error");
            setErrorMsg(statusData.error || "Processing failed.");
          }
        } catch (err) {
          console.error("Poll error:", err);
        }
      }, 2500);
    } catch (err: unknown) {
      setUploadStatus("error");
      const message = err instanceof Error ? err.message : "Something went wrong.";
      setErrorMsg(message);
      toast.error(message);
    }
  };

  const getStageIndex = () => STAGES.findIndex((s) => s.key === currentStage);

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-white tracking-tight mb-2">Create New Reel</h1>
        <p className="text-white/50 text-sm">
          Upload a video to find a candidate clip, center-crop it to 9:16, and add word-timed captions when transcription is available.
        </p>
        {dbUser?.plan === "FREE" && (
          <div className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-violet-300 bg-violet-500/10 border border-violet-500/20 px-3.5 py-1.5 rounded-full">
            <Sparkles className="w-3.5 h-3.5 text-violet-400" />
            {Math.max(0, BILLING_PLANS.FREE.credits - (dbUser.lifetimeFreeReelsUsed || 0))} free reel{BILLING_PLANS.FREE.credits - (dbUser.lifetimeFreeReelsUsed || 0) === 1 ? "" : "s"} remaining
          </div>
        )}
      </div>

      <AnimatePresence mode="wait">
        {/* IDLE — File Picker */}
        {uploadStatus === "idle" && (
          <motion.div
            key="idle"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            <div
              className={`border-2 border-dashed rounded-3xl p-12 text-center transition-all cursor-pointer ${
                isDragging
                  ? "border-violet-500 bg-violet-500/10 scale-[1.01]"
                  : selectedFile
                  ? "border-emerald-500/40 bg-emerald-500/5"
                  : "border-white/[0.08] bg-[#0A0A0A] hover:border-violet-500/30 hover:bg-white/[0.02]"
              }`}
              onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => { e.preventDefault(); setIsDragging(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
              onClick={() => !selectedFile && fileInputRef.current?.click()}
            >
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="video/*"
                onChange={(e) => { if (e.target.files?.[0]) handleFile(e.target.files[0]); }}
              />

              {selectedFile ? (
                <div className="flex flex-col items-center">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mb-4">
                    <FileVideo className="w-8 h-8 text-emerald-400" />
                  </div>
                  <p className="font-semibold text-white mb-1">{selectedFile.name}</p>
                  <p className="text-xs text-white/40">{(selectedFile.size / 1024 / 1024).toFixed(1)} MB</p>
                  <button
                    onClick={(e) => { e.stopPropagation(); setSelectedFile(null); }}
                    className="mt-4 text-xs text-red-400/80 hover:text-red-400 transition-colors"
                  >
                    Change video
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <div className="w-16 h-16 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mb-5">
                    <UploadCloud className={`w-8 h-8 ${isDragging ? "text-violet-400" : "text-violet-300"}`} />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">Drag & drop your video here</h3>
                  <p className="text-xs text-white/40 mb-6 max-w-xs leading-relaxed">
                    Supports MP4, MOV, WebM up to 200MB. Podcasts, speeches, talks, and tutorials work best.
                  </p>
                  <span className="px-6 py-2.5 rounded-full border border-white/[0.08] bg-white/[0.04] text-xs font-medium text-white hover:bg-white/[0.08] transition-colors">
                    Browse Files
                  </span>
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-2 text-sm text-white/70">
                Export format
                <select value={exportPreset} onChange={(event) => setExportPreset(event.target.value as ExportPresetId)} className="rounded-lg border border-white/10 bg-[#0A0A0A] px-3 py-2.5 text-white">
                  {Object.values(EXPORT_PRESETS).map((preset) => <option key={preset.id} value={preset.id}>{preset.label}</option>)}
                </select>
              </label>
              <label className="flex items-center gap-3 self-end rounded-lg border border-white/10 px-3 py-3 text-sm text-white/70">
                <input type="checkbox" checked={watermarkOnExport} onChange={(event) => setWatermarkOnExport(event.target.checked)} className="accent-violet-500" />
                Include ReelForge watermark
              </label>
              <label className="flex flex-col gap-2 text-sm text-white/70">
                Hook template
                <select value={hookTemplate} onChange={(event) => setHookTemplate(event.target.value as HookTemplateId)} className="rounded-lg border border-white/10 bg-[#0A0A0A] px-3 py-2.5 text-white">
                  {Object.values(HOOK_TEMPLATES).map((template) => <option key={template.id} value={template.id}>{template.label}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-2 text-sm text-white/70">
                Caption template
                <select value={captionTemplate} onChange={(event) => setCaptionTemplate(event.target.value as CaptionTemplateId)} className="rounded-lg border border-white/10 bg-[#0A0A0A] px-3 py-2.5 text-white">
                  {Object.values(CAPTION_TEMPLATES).map((template) => <option key={template.id} value={template.id}>{template.label}</option>)}
                </select>
              </label>
            </div>

            {selectedFile && (
              <motion.button
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={handleUpload}
                className="w-full py-4 rounded-2xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:opacity-90 active:scale-[0.99] text-white font-medium text-base transition-all shadow-[0_0_30px_rgba(139,92,246,0.25)] flex items-center justify-center gap-3"
              >
                <Sparkles className="w-5 h-5 text-violet-200" />
                Create Reel · 1 credit
              </motion.button>
            )}
          </motion.div>
        )}

        {/* UPLOADING / PROCESSING */}
        {(uploadStatus === "uploading" || uploadStatus === "processing") && (
          <motion.div
            key="processing"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="p-8 md:p-10 rounded-3xl glass-panel-premium border border-white/[0.06]"
          >
            {/* Pulsing Glow Spinner */}
            <div className="flex justify-center mb-8">
              <div className="relative w-20 h-20">
                <div className="absolute inset-0 rounded-full border-4 border-white/[0.04]" />
                <div className="absolute inset-0 rounded-full border-4 border-violet-500 border-t-transparent animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Sparkles className="w-8 h-8 text-violet-400 animate-pulse" />
                </div>
              </div>
            </div>
            <h3 className="text-xl font-bold text-center text-white mb-2">
              {uploadStatus === "uploading" ? "Uploading your video..." : "Processing your video..."}
            </h3>
            <p className="text-center text-white/40 text-xs mb-8">
              {uploadStatus === "uploading" ? "Please keep this tab open while uploading." : "Rendering vertical 9:16 cut, subtitles, and audio mixing..."}
            </p>

            {/* Stage list */}
            <div className="space-y-3.5 max-w-md mx-auto">
              {STAGES.filter(s => s.key !== "COMPLETED").map((stage, i) => {
                const stageIdx = getStageIndex();
                const isDone = i < stageIdx;
                const isCurrent = i === stageIdx;
                return (
                  <div key={stage.key} className={`flex items-center gap-3.5 text-sm transition-all duration-300 ${isDone ? "text-emerald-400" : isCurrent ? "text-violet-300 font-medium" : "text-white/20"}`}>
                    <div className={`w-6 h-6 rounded-full border flex items-center justify-center flex-shrink-0 transition-all ${
                      isDone 
                        ? "border-emerald-400/80 bg-emerald-500/10 text-emerald-400" 
                        : isCurrent 
                        ? "border-violet-500 bg-violet-500/20 text-violet-300 animate-pulse" 
                        : "border-white/[0.08] text-transparent"
                    }`}>
                      {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : isCurrent ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                    </div>
                    <span>{stage.label}</span>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* ERROR */}
        {uploadStatus === "error" && (
          <motion.div
            key="error"
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-8 rounded-3xl bg-red-500/5 border border-red-500/20 text-center"
          >
            <XCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">Generation Encountered an Issue</h3>
            <p className="text-white/50 text-sm mb-6 max-w-md mx-auto">{errorMsg}</p>
            <button
              onClick={() => { setUploadStatus("idle"); setSelectedFile(null); setErrorMsg(""); }}
              className="px-6 py-3 rounded-full bg-white/[0.08] hover:bg-white/[0.12] transition-colors text-xs font-medium text-white"
            >
              Try Again
            </button>
            {errorMsg.toLowerCase().includes("credit") && (
              <button
                onClick={() => router.push("/pricing")}
                className="ml-3 px-6 py-3 rounded-full bg-violet-600 hover:bg-violet-500 transition-colors text-xs font-medium text-white"
              >
                View credit packs
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


