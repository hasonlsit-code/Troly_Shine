"use client";

import React, { useId } from "react";

interface ShinneAvatarProps {
  size?: "sm" | "md" | "lg";
  state?: "idle" | "listening" | "thinking" | "speaking";
  className?: string;
}

export function ShinneAvatar({
  size = "md",
  state = "idle",
  className = "",
}: ShinneAvatarProps) {
  const gradId = useId();
  const dims =
    size === "sm"
      ? "h-7 w-7 rounded-lg"
      : size === "lg"
        ? "h-12 w-12 rounded-2xl"
        : "h-9 w-9 rounded-xl";

  const isActive = state !== "idle";

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-[var(--border-strong)] bg-gradient-to-br from-[#241e19] to-[#110f0d] shadow-sm ${dims} ${className}`}
    >
      <div
        className={`pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(248,176,123,0.48),transparent_70%)] transition-opacity duration-500 ${
          isActive ? "opacity-100 animate-shinne-breathe" : "opacity-65"
        }`}
      />
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className={`relative z-10 h-[66%] w-[66%] transition-transform duration-500 ${
          state === "thinking" ? "animate-spin" : ""
        }`}
        style={state === "thinking" ? { animationDuration: "5s" } : undefined}
      >
        <defs>
          <linearGradient id={gradId} x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFF5EB" />
            <stop offset="55%" stopColor="#F8BA87" />
            <stop offset="100%" stopColor="#DF7342" />
          </linearGradient>
        </defs>
        <path
          d="M32 6C34.5 21 43 29.5 58 32C43 34.5 34.5 43 32 58C29.5 43 21 34.5 6 32C21 29.5 29.5 21 32 6Z"
          fill={`url(#${gradId})`}
        />
        <circle cx="32" cy="32" r="4.8" fill="#171310" />
        <circle cx="32" cy="32" r="2.2" fill="#FFE7D1" />
      </svg>
    </div>
  );
}
