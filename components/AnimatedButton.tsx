"use client";

import React, { useState } from "react";
import { motion, type HTMLMotionProps } from "framer-motion";

interface AnimatedButtonProps extends Omit<HTMLMotionProps<"button">, "children"> {
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "outline";
  isLoading?: boolean;
}

export default function AnimatedButton({
  children,
  variant = "primary",
  isLoading = false,
  className = "",
  ...props
}: AnimatedButtonProps) {
  const [isHovered, setIsHovered] = useState(false);

  const baseClasses =
    "relative overflow-hidden font-medium rounded-2xl transition-all duration-300 flex items-center justify-center gap-2 px-6 py-3.5 z-10 group";

  const variants = {
    primary:
      "bg-[#13121A] text-white border border-white/[0.08] hover:border-purple-500/50 shadow-[0_0_20px_rgba(139,92,246,0.15)] hover:shadow-[0_0_30px_rgba(139,92,246,0.3)]",
    secondary: "bg-white/[0.03] text-neutral-300 hover:text-white border border-transparent hover:border-white/10 hover:bg-white/[0.06] backdrop-blur-md",
    outline: "border border-purple-500/50 text-purple-400 hover:bg-purple-500/10 hover:border-purple-400 hover:text-purple-300",
  };

  return (
    <motion.button
      whileHover={{ scale: 1.01, y: -2 }}
      whileTap={{ scale: 0.98 }}
      onHoverStart={() => setIsHovered(true)}
      onHoverEnd={() => setIsHovered(false)}
      className={`${baseClasses} ${variants[variant]} ${className} ${
        isLoading || props.disabled ? "opacity-70 cursor-not-allowed" : ""
      }`}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {/* Aurora Background Effect for Primary */}
      {variant === "primary" && (
        <div className="absolute inset-0 z-[-1] overflow-hidden rounded-2xl">
          <motion.div
            animate={{
              x: isHovered ? ["0%", "50%", "0%"] : "0%",
              y: isHovered ? ["0%", "-20%", "0%"] : "0%",
            }}
            transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
            className="absolute -top-[50%] -left-[50%] w-[200%] h-[200%] bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-purple-600/40 via-indigo-600/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-2xl"
          />
        </div>
      )}
      
      {/* Subtle top border highlight for 3D effect */}
      <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent opacity-50" />
      
      {isLoading ? (
        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      ) : (
        <div className="relative z-10 flex items-center justify-center gap-2">
          {children}
        </div>
      )}
    </motion.button>
  );
}
