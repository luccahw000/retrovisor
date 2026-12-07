"use client";

// "Stats Card 1" do 21st. No HQ: número em pt-BR (o original passava string para o
// Intl.NumberFormat), ação vira link (a página é server e não passa função),
// cores pelos tokens e rótulo do gráfico configurável.

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { motion, useInView, useAnimation, useSpring, type Variants } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

const MotionCard = motion.create(Card);

type ChartDataItem = {
  name: string;
  /** Altura em % (0–100). */
  value: number;
  /** Texto do tooltip nativo. */
  title?: string;
  color?: string;
};

export interface StatsCardProps {
  title: string;
  currentValue: number;
  valuePrefix?: string;
  valuePostfix?: string;
  description: React.ReactNode;
  chartData: ChartDataItem[];
  chartLabel?: string;
  href?: string;
  className?: string;
  defaultBarColor?: string;
  highlightedBarColor?: string;
}

const AnimatedValue = ({ value, prefix = "", postfix = "" }: { value: number; prefix?: string; postfix?: string }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const spring = useSpring(0, { damping: 30, stiffness: 100, mass: 1 });

  useEffect(() => {
    if (isInView) spring.set(value);
  }, [spring, isInView, value]);

  useEffect(() => {
    const unsubscribe = spring.on("change", (latest) => {
      if (ref.current) ref.current.textContent = `${prefix}${Math.round(latest).toLocaleString("pt-BR")}${postfix}`;
    });
    return () => unsubscribe();
  }, [prefix, postfix, spring]);

  return (
    <span ref={ref}>
      {prefix}0{postfix}
    </span>
  );
};

const barVariants: Variants = {
  hidden: { height: "0%" },
  visible: { height: "var(--bar-height, 0%)", transition: { type: "spring", damping: 15, stiffness: 100 } },
};

export const StatsCard = React.forwardRef<HTMLDivElement, StatsCardProps>(
  (
    {
      title,
      currentValue,
      valuePrefix,
      valuePostfix,
      description,
      chartData,
      chartLabel = "Gráfico",
      href,
      className,
      defaultBarColor = "bg-primary/25",
      highlightedBarColor = "bg-primary",
    },
    ref,
  ) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const isInView = useInView(cardRef, { once: true, amount: 0.4 });
    const controls = useAnimation();

    useEffect(() => {
      if (isInView) controls.start("visible");
    }, [isInView, controls]);

    const header = (
      <>
        <h3 className="text-[13px] font-medium text-muted-foreground">{title}</h3>
        {href && <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-1" />}
      </>
    );

    return (
      <MotionCard
        ref={ref}
        className={cn("w-full overflow-hidden", className)}
        whileHover={{ scale: 1.015, y: -3 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
      >
        <CardHeader className="flex flex-row items-center justify-between p-5 pb-2">
          {href ? (
            <Link href={href} className="group flex w-full items-center justify-between rounded-md text-left" aria-label={`${title}, ver mais`}>
              {header}
            </Link>
          ) : (
            <div className="flex w-full items-center justify-between">{header}</div>
          )}
        </CardHeader>
        <CardContent className="p-5 pt-0">
          <div ref={cardRef} className="flex flex-col gap-4">
            <div>
              <p className="text-[28px] font-bold tracking-tight text-card-foreground tnum">
                <AnimatedValue value={currentValue} prefix={valuePrefix} postfix={valuePostfix} />
              </p>
              <p className="text-[12.5px] text-muted-foreground">{description}</p>
            </div>

            <motion.div className="flex h-20 w-full items-end gap-2" initial="hidden" animate={controls} transition={{ staggerChildren: 0.08 }} role="img" aria-label={chartLabel}>
              {chartData.map((item, index) => (
                <div key={item.name + index} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={item.title}>
                  <motion.div
                    className={cn(
                      "w-full rounded-t-md",
                      item.color ? item.color : index === chartData.length - 1 ? highlightedBarColor : defaultBarColor,
                    )}
                    variants={barVariants}
                    style={{ "--bar-height": `${Math.max(item.value, 2)}%` } as React.CSSProperties}
                  />
                  <span className="text-[10.5px] font-medium text-muted-foreground">{item.name}</span>
                </div>
              ))}
            </motion.div>
          </div>
        </CardContent>
      </MotionCard>
    );
  },
);

StatsCard.displayName = "StatsCard";
