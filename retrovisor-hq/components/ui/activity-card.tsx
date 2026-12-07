"use client";

// "Activity Card" do 21st. No HQ:
// - anéis em SVG de verdade (o original cortava a borda com clip-path, o que não
//   desenha uma porcentagem circular);
// - cor por métrica via prop, nos tokens do tema;
// - metas só leitura quando não há onToggleGoal (o HQ não grava metas ainda);
// - "ver detalhes" vira link e os textos ficam em PT-BR.

import { Activity, ArrowUpRight, Plus, Target, CheckCircle2, Circle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";

export interface Metric {
  label: string;
  value: string;
  /** Porcentagem do anel, 0–100. */
  trend: number;
  unit?: string;
  color?: string;
  caption?: string;
}

export interface Goal {
  id: string;
  title: string;
  isCompleted: boolean;
}

interface ActivityCardProps {
  category?: string;
  title?: string;
  metrics?: Metric[];
  dailyGoals?: Goal[];
  goalsTitle?: string;
  onAddGoal?: () => void;
  onToggleGoal?: (goalId: string) => void;
  detailsHref?: string;
  detailsLabel?: string;
  className?: string;
}

function Ring({ pct, color, grow }: { pct: number; color: string; grow: boolean }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, pct));
  return (
    <svg viewBox="0 0 100 100" className={cn("absolute inset-0 -rotate-90 transition-transform duration-500", grow && "scale-105")} aria-hidden="true">
      <circle cx="50" cy="50" r={r} fill="none" stroke="var(--line)" strokeWidth="8" />
      <circle
        cx="50"
        cy="50"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={`${(v / 100) * c} ${c}`}
        style={{ transition: "stroke-dasharray 900ms ease" }}
      />
    </svg>
  );
}

export function ActivityCard({
  category = "Atividade",
  title = "Progresso de hoje",
  metrics = [],
  dailyGoals = [],
  goalsTitle = "Metas de hoje",
  onAddGoal,
  onToggleGoal,
  detailsHref,
  detailsLabel = "Ver detalhes",
  className,
}: ActivityCardProps) {
  const [isHovering, setIsHovering] = useState<string | null>(null);
  const done = dailyGoals.filter((g) => g.isCompleted).length;

  return (
    <div
      className={cn(
        "relative h-full glass rounded-[var(--radius-card)] border p-5 transition-colors md:p-6",
        className,
      )}
    >
      <div className="mb-5 flex items-center gap-3">
        <div className="rounded-full bg-surface-2 p-2">
          <Activity className="h-5 w-5 text-crit" />
        </div>
        <div>
          <h3 className="text-[15px] font-semibold tracking-tight">{title}</h3>
          <p className="text-fg-3 text-[12px]">{category}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="relative flex flex-col items-center text-center"
            onMouseEnter={() => setIsHovering(m.label)}
            onMouseLeave={() => setIsHovering(null)}
            title={m.caption}
          >
            <div className="relative size-[84px]">
              <Ring pct={m.trend} color={m.color ?? "var(--accent)"} grow={isHovering === m.label} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[18px] font-bold leading-none tnum">{m.value}</span>
                {m.unit && <span className="text-fg-3 mt-0.5 text-[10.5px]">{m.unit}</span>}
              </div>
            </div>
            <span className="mt-2.5 text-[12.5px] font-medium">{m.label}</span>
            <span className="text-fg-3 text-[11px] tnum">{Math.round(m.trend)}%</span>
          </div>
        ))}
      </div>

      <div className="mt-6 space-y-5">
        <div className="h-px bg-gradient-to-r from-transparent via-line-strong to-transparent" />

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-2 text-[13px] font-medium">
              <Target className="h-4 w-4 text-fg-3" />
              {goalsTitle}
              <span className="text-fg-3 font-normal tnum">
                {done}/{dailyGoals.length}
              </span>
            </h4>
            {onAddGoal && (
              <button type="button" onClick={onAddGoal} aria-label="Adicionar meta" className="rounded-full p-1.5 transition-colors hover:bg-surface-2">
                <Plus className="h-4 w-4 text-fg-3" />
              </button>
            )}
          </div>

          <div className="space-y-2">
            {dailyGoals.map((goal) => {
              const Icon = goal.isCompleted ? CheckCircle2 : Circle;
              const cls = "flex w-full items-center gap-3 rounded-xl border border-line bg-surface-2 p-3 text-left";
              const inner = (
                <>
                  <Icon className={cn("h-5 w-5 shrink-0", goal.isCompleted ? "text-ok" : "text-fg-3")} />
                  <span className={cn("text-[13px]", goal.isCompleted ? "text-fg-3 line-through" : "text-fg")}>{goal.title}</span>
                </>
              );
              return onToggleGoal ? (
                <button key={goal.id} onClick={() => onToggleGoal(goal.id)} className={cn(cls, "transition-colors hover:border-line-strong")}>
                  {inner}
                </button>
              ) : (
                <div key={goal.id} className={cls}>
                  {inner}
                </div>
              );
            })}
          </div>
        </div>

        {detailsHref && (
          <div className="border-t border-line pt-4">
            <Link href={detailsHref} className="text-fg-2 inline-flex items-center gap-2 text-[13px] font-medium transition-colors hover:text-fg">
              {detailsLabel}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
