import React from "react";
import clsx from "clsx";

interface AuditmeeBrandProps {
  className?: string;
  size?: "sm" | "md" | "lg" | "xl";
}

export const AuditmeeBrand: React.FC<AuditmeeBrandProps> = ({
  className,
  size = "md",
}) => {
  const sizeClasses = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-xl",
    xl: "text-2xl",
  };

  return (
    <div
      className={clsx(
        "inline-flex items-center select-none font-bold tracking-tight text-neutral-950",
        sizeClasses[size],
        className
      )}
    >
      <span className="font-bold lowercase">auditmee</span>
    </div>
  );
};
