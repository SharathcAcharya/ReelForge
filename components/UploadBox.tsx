"use client";

import React, { useState, useRef } from "react";
import { UploadCloud, FileVideo, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface UploadBoxProps {
  onFileSelect: (file: File) => void;
}

export default function UploadBox({ onFileSelect }: UploadBoxProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith("video/")) {
        setSelectedFile(file);
        onFileSelect(file);
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      if (file.type.startsWith("video/")) {
        setSelectedFile(file);
        onFileSelect(file);
      }
    }
  };

  const clearSelection = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="relative group w-full h-[400px] rounded-3xl overflow-hidden p-[1px]">
      {/* Animated Border Gradient behind the box */}
      <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent group-hover:via-purple-500/50 transition-all duration-700 opacity-50" />
      
      {isDragging && (
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
          className="absolute inset-[-100%] bg-[conic-gradient(from_0deg,transparent_0_340deg,rgba(139,92,246,0.8)_360deg)] opacity-100" 
        />
      )}

      <div
        onClick={() => !selectedFile && fileInputRef.current?.click()}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative w-full h-full rounded-[23px] flex flex-col items-center justify-center text-center cursor-pointer overflow-hidden transition-colors duration-500 ${
          isDragging
            ? "bg-[#1C1A27]/90 border border-transparent"
            : selectedFile
            ? "bg-[#0B0A10]/80 border border-green-500/20"
            : "bg-[#0B0A10]/60 border border-white/5 hover:bg-[#13121A]/80 hover:border-white/10"
        } backdrop-blur-3xl`}
      >
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleFileChange}
          accept="video/*"
          className="hidden"
        />

        <AnimatePresence mode="wait">
          {selectedFile ? (
            <motion.div 
              key="selected"
              initial={{ scale: 0.9, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: -10 }}
              className="flex flex-col items-center z-10"
            >
              <div className="relative w-24 h-24 mb-6">
                <div className="absolute inset-0 bg-green-500/20 rounded-full animate-pulse" />
                <div className="absolute inset-2 bg-green-500/20 rounded-full backdrop-blur-sm flex items-center justify-center border border-green-500/30">
                  <FileVideo className="w-10 h-10 text-green-400" />
                </div>
              </div>
              <p className="text-white font-semibold text-xl mb-2">{selectedFile.name}</p>
              <p className="text-neutral-400 text-sm font-mono bg-black/30 px-3 py-1 rounded-full border border-white/5">
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
              </p>
              <button
                onClick={clearSelection}
                className="mt-8 flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 hover:text-red-300 transition-colors font-medium border border-red-500/20"
              >
                <X className="w-4 h-4" />
                Remove File
              </button>
            </motion.div>
          ) : (
            <motion.div 
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center z-10 pointer-events-none"
            >
              <motion.div 
                animate={isDragging ? { y: [0, -10, 0] } : {}}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                className="w-24 h-24 rounded-full bg-white/[0.02] border border-white/[0.05] flex items-center justify-center mb-8 shadow-[0_0_50px_rgba(255,255,255,0.02)]"
              >
                <UploadCloud className={`w-12 h-12 transition-colors duration-300 ${isDragging ? "text-purple-400" : "text-neutral-500"}`} />
              </motion.div>
              <h3 className="text-3xl font-bold text-white mb-4 tracking-tight">
                {isDragging ? "Drop to upload" : "Select a video"}
              </h3>
              <p className="text-neutral-400 max-w-sm leading-relaxed mb-8">
                Drag and drop your raw footage here. We support <span className="text-white font-medium">MP4</span>, <span className="text-white font-medium">MOV</span>, and <span className="text-white font-medium">WEBM</span> up to 200MB.
              </p>
              <div className="px-8 py-3.5 rounded-2xl bg-white/[0.05] border border-white/[0.08] text-white font-medium group-hover:bg-white/[0.08] transition-all duration-300">
                Browse Files
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
