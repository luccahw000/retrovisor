import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

// "Statistics Card 7" do 21st. O arquivo principal da colagem era um contador de exemplo;
// o card de verdade estava no demo e virou este componente. Card, Badge e Avatar do
// pacote "radix-ui" não entraram: a faixa usa os tokens do HQ direto, sem dependência nova.

type Tone = "ok" | "warn" | "crit" | "accent" | "idle";

const BADGE: Record<Tone, string> = {
  ok: "bg-ok-bg text-ok",
  warn: "bg-warn-bg text-warn",
  crit: "bg-crit-bg text-crit",
  accent: "bg-accent-2 text-accent",
  idle: "bg-surface-2 text-fg-3",
};
const TEXT: Record<Tone, string> = { ok: "text-ok", warn: "text-warn", crit: "text-crit", accent: "text-accent", idle: "text-fg-2" };

export type StatisticItem = {
  title: string;
  subtitle?: string;
  value: React.ReactNode;
  /** Cor do badge e do destaque da linha de baixo. */
  tone?: Tone;
  badge?: { text: string; icon?: LucideIcon };
  /** Linha de baixo: destaque colorido + resto neutro. */
  subtext?: { strong?: React.ReactNode; rest?: React.ReactNode };
  href?: string;
};

function StatisticCard({ item }: { item: StatisticItem }) {
  const tone = item.tone ?? "idle";
  const Icon = item.badge?.icon;
  const body = (
    <div className="flex h-full flex-col justify-between gap-5 p-5">
      <div>
        <div className="text-[13.5px] font-semibold text-foreground">{item.title}</div>
        {item.subtitle && <div className="text-[12px] text-muted-foreground">{item.subtitle}</div>}
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[26px] font-bold leading-none tracking-tight tnum">{item.value}</span>
          {item.badge && (
            <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-medium", BADGE[tone])}>
              {Icon && <Icon className="size-3" />}
              {item.badge.text}
            </span>
          )}
        </div>
        {/* A linha existe mesmo vazia, para os números da faixa ficarem alinhados. */}
        <div className="min-h-[18px] text-[12px]">
          {item.subtext?.strong != null && <span className={cn("font-medium", TEXT[tone])}>{item.subtext.strong} </span>}
          {item.subtext?.rest != null && <span className="text-muted-foreground">{item.subtext.rest}</span>}
        </div>
      </div>
    </div>
  );
  return (
    <div className="min-w-0 shadow-[1px_0_0_var(--line),0_1px_0_var(--line)] transition-colors has-[a:hover]:bg-surface-2/60">
      {item.href ? (
        <Link href={item.href} className="block h-full">
          {body}
        </Link>
      ) : (
        body
      )}
    </div>
  );
}

/** Faixa de indicadores com divisórias de 1px, como no original. */
export function StatisticGrid({ items, className }: { items: StatisticItem[]; className?: string }) {
  const cols = items.length >= 5 ? "xl:grid-cols-5" : items.length === 4 ? "xl:grid-cols-4" : "xl:grid-cols-3";
  return (
    <div
      className={cn(
        "glass grid grid-cols-1 overflow-hidden rounded-[var(--radius-card)] border sm:grid-cols-2",
        cols,
        items.length % 2 === 1 && "[&>*:last-child]:sm:col-span-2 [&>*:last-child]:xl:col-span-1",
        className,
      )}
    >
      {items.map((it) => (
        <StatisticCard key={it.title} item={it} />
      ))}
    </div>
  );
}

export default StatisticGrid;
