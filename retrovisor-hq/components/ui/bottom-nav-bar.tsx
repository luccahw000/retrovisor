"use client";

// 21st.dev · Bottom Nav Bar (@arunachalam/bottom-nav-bar), da biblioteca do Lucca no Notion.
// Adaptado: itens por props (link ou ação), ativo pela rota, selo de contagem e área segura do iPhone.

import Link from "next/link";
import { motion } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type BottomNavItem = {
  label: string;
  icon: LucideIcon;
  href?: string;
  onSelect?: () => void;
  active?: boolean;
  badge?: number;
};

const MOBILE_LABEL_WIDTH = 72;

type BottomNavBarProps = {
  items: BottomNavItem[];
  className?: string;
  stickyBottom?: boolean;
};

export function BottomNavBar({ items, className, stickyBottom = false }: BottomNavBarProps) {
  return (
    <motion.nav
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 26 }}
      role="navigation"
      aria-label="Navegação inferior"
      className={cn(
        "flex h-[56px] max-w-[95vw] items-center space-x-1 rounded-full border border-line bg-surface p-2 shadow-xl",
        stickyBottom && "fixed inset-x-0 bottom-[max(16px,env(safe-area-inset-bottom))] z-40 mx-auto w-fit",
        className,
      )}
    >
      {items.map((item) => {
        const Icon = item.icon;
        const isActive = !!item.active;
        const cls = cn(
          "relative flex h-11 min-w-[44px] items-center gap-0 rounded-full px-3 py-2 transition-colors duration-200",
          isActive ? "gap-2 bg-accent-2 text-accent" : "bg-transparent text-fg-3 hover:bg-surface-2",
          "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
        );
        const inner = (
          <>
            <span className="relative">
              <Icon size={22} strokeWidth={2} aria-hidden className="transition-colors duration-200" />
              {!!item.badge && item.badge > 0 && (
                <span className="absolute -right-2 -top-1.5 min-w-4 rounded-full bg-crit px-1 text-center text-[9px] font-semibold leading-4 text-white tnum">
                  {item.badge > 99 ? "99+" : item.badge}
                </span>
              )}
            </span>
            <motion.span
              initial={false}
              animate={{
                width: isActive ? `${MOBILE_LABEL_WIDTH}px` : "0px",
                opacity: isActive ? 1 : 0,
                marginLeft: isActive ? "8px" : "0px",
              }}
              transition={{
                width: { type: "spring", stiffness: 350, damping: 32 },
                opacity: { duration: 0.19 },
                marginLeft: { duration: 0.19 },
              }}
              className="flex max-w-[72px] items-center overflow-hidden"
            >
              <span
                className={cn(
                  "select-none overflow-hidden text-ellipsis whitespace-nowrap text-[13px] font-medium leading-[1.9]",
                  isActive ? "text-accent" : "opacity-0",
                )}
                title={item.label}
              >
                {item.label}
              </span>
            </motion.span>
          </>
        );
        return item.href ? (
          <motion.span key={item.label} whileTap={{ scale: 0.97 }} className="inline-flex">
            <Link href={item.href} aria-label={item.label} aria-current={isActive ? "page" : undefined} className={cls}>
              {inner}
            </Link>
          </motion.span>
        ) : (
          <motion.button key={item.label} type="button" whileTap={{ scale: 0.97 }} onClick={item.onSelect} aria-label={item.label} className={cls}>
            {inner}
          </motion.button>
        );
      })}
    </motion.nav>
  );
}

export default BottomNavBar;
