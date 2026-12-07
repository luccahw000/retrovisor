"use client";

// Badge do 21st (cvui). No HQ: cores pelos tokens do tema no lugar do #111 fixo,
// hover por CSS (o backgroundColor do whileHover travava no escuro) e sombra leve.

import React from "react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import { X, Loader2 } from "lucide-react";

type BadgeProps = {
  label: string;
  variant?: "primary" | "secondary" | "success" | "warning" | "error";
  size?: "small" | "medium" | "large";
  icon?: React.ReactNode;
  onClick?: () => void;
  removable?: boolean;
  className?: string;
  maxWidth?: string | number;
  appearance?: "solid" | "outline" | "subtle";
  onRemove?: () => void;
  isLoading?: boolean;
  title?: string;
};

const variantStyles = {
  primary: {
    solid: "bg-fg text-surface hover:bg-fg/85",
    outline: "border border-line-strong text-fg hover:border-fg",
    subtle: "bg-surface-2 text-fg hover:bg-line",
  },
  secondary: {
    solid: "bg-accent text-accent-ink hover:bg-accent/90",
    outline: "border border-accent/40 text-accent hover:border-accent",
    subtle: "bg-accent-2 text-accent hover:bg-accent-2/70",
  },
  success: {
    solid: "bg-ok text-white",
    outline: "border border-ok/50 text-ok",
    subtle: "bg-ok-bg text-ok",
  },
  warning: {
    solid: "bg-warn text-white",
    outline: "border border-warn/50 text-warn",
    subtle: "bg-warn-bg text-warn",
  },
  error: {
    solid: "bg-crit text-white",
    outline: "border border-crit/50 text-crit",
    subtle: "bg-crit-bg text-crit",
  },
};

const sizeStyles = {
  small: "text-[11.5px] px-2.5 py-1",
  medium: "text-[13px] px-3 py-1.5",
  large: "text-base px-4 py-2.5",
};

export const Badge = ({
  label,
  variant = "primary",
  size = "medium",
  icon,
  onClick,
  removable = false,
  className,
  maxWidth,
  appearance = "solid",
  onRemove,
  isLoading = false,
  title,
}: BadgeProps) => {
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onClick?.();
  };

  const handleRemove = (e: React.MouseEvent) => {
    e.stopPropagation();
    onRemove?.();
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 6, filter: "blur(6px)" }}
      animate={{ opacity: 1, scale: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.4, ease: "easeInOut", type: "spring" }}
      whileHover={onClick ? { scale: 1.05, transition: { duration: 0.2, type: "spring" } } : undefined}
      onClick={onClick ? handleClick : undefined}
      onKeyDown={onClick ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onClick()) : undefined}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      title={title}
      style={{ maxWidth }}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-xl font-medium transition-colors",
        variantStyles[variant][appearance],
        sizeStyles[size],
        onClick && "cursor-pointer",
        className,
      )}
    >
      {isLoading ? (
        <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, ease: "linear", repeat: Infinity }} className="flex-shrink-0">
          <Loader2 className="h-3.5 w-3.5" />
        </motion.div>
      ) : (
        icon && <span className="flex-shrink-0">{icon}</span>
      )}
      <span className="truncate">{label}</span>
      {removable && (
        <motion.button
          type="button"
          aria-label={`Remover ${label}`}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ scale: 1.1 }}
          className="flex items-center justify-center rounded-md p-0.5 opacity-60 hover:opacity-100"
          onClick={handleRemove}
        >
          <X className="h-3.5 w-3.5" />
        </motion.button>
      )}
    </motion.div>
  );
};
