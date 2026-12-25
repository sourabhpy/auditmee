import React from "react";
import clsx from "clsx";

export type BadgeVariant =
  | "neutral"
  | "blue"
  | "pass"
  | "fail"
  | "inconclusive"
  | "ai"
  | "critical"
  | "high"
  | "medium"
  | "low"
  | "outline";

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
  size?: "sm" | "md";
}

export const Badge: React.FC<BadgeProps> = ({
  children,
  variant = "neutral",
  className,
  size = "sm",
}) => {
  const variants: Record<BadgeVariant, string> = {
    neutral: "bg-neutral-100 text-neutral-700 border-neutral-200",
    outline: "bg-white text-neutral-700 border-neutral-200",
    blue: "bg-blue-500 text-white border-blue-500",
    pass: "bg-emerald-500 text-white border-emerald-500",
    fail: "bg-red-500 text-white border-red-500",
    inconclusive: "bg-amber-500 text-white border-amber-500",
    ai: "bg-purple-500 text-white border-purple-500",
    critical: "bg-red-500 text-white border-red-500",
    high: "bg-amber-500 text-white border-amber-500",
    medium: "bg-blue-500 text-white border-blue-500",
    low: "bg-white text-neutral-600 border-neutral-200",
  };

  const sizes = {
    sm: "px-1.5 py-0.5 text-[11px]",
    md: "px-2.5 py-1 text-xs",
  };

  return (
    <span
      className={clsx(
        "inline-flex items-center font-bold rounded-md border tracking-wide uppercase whitespace-nowrap",
        variants[variant],
        sizes[size],
        className
      )}
    >
      {children}
    </span>
  );
};
