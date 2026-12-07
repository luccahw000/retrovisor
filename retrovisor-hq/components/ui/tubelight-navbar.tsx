"use client"

import React, { useEffect, useState } from "react"
import { motion } from "framer-motion"
import Link from "next/link"
import { LucideIcon } from "lucide-react"
import { cn } from "@/lib/utils"

interface NavItem {
  name: string
  url: string
  icon: LucideIcon
  /** Número pequeno ao lado do nome (ex.: pendências). */
  badge?: number
}

interface NavBarProps {
  items: NavItem[]
  className?: string
  itemClassName?: string
  /** Aba ativa controlada de fora (ex.: pela rota). Sem isso, guarda o clique. */
  active?: string
  /** false = a barra fica no fluxo do layout, sem `fixed`. */
  floating?: boolean
}

export function NavBar({ items, className, itemClassName, active, floating = true }: NavBarProps) {
  const [activeTab, setActiveTab] = useState(items[0]?.name)
  useEffect(() => {
    if (active) setActiveTab(active)
  }, [active])

  return (
    <div
      className={cn(
        floating && "fixed bottom-0 sm:top-0 left-1/2 -translate-x-1/2 z-50 mb-6 sm:pt-6",
        className,
      )}
    >
      <div className="glass flex items-center gap-1 border py-1 px-1 rounded-full">
        {items.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.name

          return (
            <Link
              key={item.name}
              href={item.url}
              onClick={() => setActiveTab(item.name)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "relative cursor-pointer text-sm font-semibold px-6 py-2 rounded-full transition-colors",
                "text-foreground/80 hover:text-primary",
                isActive && "bg-muted text-primary",
                itemClassName,
              )}
            >
              <span className="hidden md:inline">{item.name}</span>
              <span className="md:hidden">
                <Icon size={18} strokeWidth={2.5} />
              </span>
              {!!item.badge && (
                <span className="ml-1.5 rounded-full bg-crit px-1.5 text-[10px] font-semibold text-white tnum">{item.badge}</span>
              )}
              {isActive && (
                <motion.div
                  layoutId="lamp"
                  className="absolute inset-0 w-full bg-primary/5 rounded-full -z-10"
                  initial={false}
                  transition={{
                    type: "spring",
                    stiffness: 300,
                    damping: 30,
                  }}
                >
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-8 h-1 bg-primary rounded-t-full">
                    <div className="absolute w-12 h-6 bg-primary/20 rounded-full blur-md -top-2 -left-2" />
                    <div className="absolute w-8 h-6 bg-primary/20 rounded-full blur-md -top-1" />
                    <div className="absolute w-4 h-4 bg-primary/20 rounded-full blur-sm top-0 left-2" />
                  </div>
                </motion.div>
              )}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
