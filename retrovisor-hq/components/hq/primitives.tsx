import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn, relTime } from "@/lib/utils";
type SourceStatus = "online" | "offline" | "erro" | "nao_configurado";

export function Panel({
  title,
  action,
  children,
  className,
  pad = true,
  id,
}: {
  title?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  pad?: boolean;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={cn(
        "min-w-0 glass rounded-[var(--radius-card)] border",
        pad && "p-5",
        className,
      )}
    >
      {(title || action) && (
        <div className={cn("mb-4 flex items-center justify-between gap-3", !pad && "px-5 pt-5")}>
          {title && <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Delta({ value, suffix = "%", invert = false }: { value: number; suffix?: string; invert?: boolean }) {
  const good = invert ? value < 0 : value >= 0;
  const Icon = value >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold tnum",
        value === 0 ? "bg-idle-bg text-fg-3" : good ? "bg-ok-bg text-ok" : "bg-crit-bg text-crit",
      )}
    >
      <Icon className="size-3" />
      {Math.abs(value).toLocaleString("pt-BR")}
      {suffix}
    </span>
  );
}

export type Tone = keyof typeof TONE;

const TONE = {
  ok: "bg-ok-bg text-ok",
  warn: "bg-warn-bg text-warn",
  crit: "bg-crit-bg text-crit",
  idle: "bg-idle-bg text-fg-3",
  accent: "bg-accent-2 text-accent",
  // Tags por categoria (design-system/reeves-hq/MASTER.md §2.2)
  blue: "bg-tag-blue-bg text-tag-blue",
  rose: "bg-tag-rose-bg text-tag-rose",
  green: "bg-tag-green-bg text-tag-green",
  amber: "bg-tag-amber-bg text-tag-amber",
  violet: "bg-tag-violet-bg text-tag-violet",
  cyan: "bg-tag-cyan-bg text-tag-cyan",
  orange: "bg-tag-orange-bg text-tag-orange",
  gray: "bg-tag-gray-bg text-tag-gray",
} as const;

/** Cor fixa de cada operação: tag, avatar, série de gráfico e fundo pastel. */
export const OP_TONE = { airbnb: "rose", br: "rose", pt: "green", pessoal: "amber", consolidado: "gray" } as const satisfies Record<string, Tone>;


export function Pill({ tone, children, dot = true }: { tone: Tone; children: React.ReactNode; dot?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-medium", TONE[tone])}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export function sourceTone(s: SourceStatus): Tone {
  return s === "online" ? "ok" : s === "offline" ? "crit" : s === "erro" ? "warn" : "idle";
}

export const SOURCE_LABEL: Record<SourceStatus, string> = {
  online: "Ao vivo",
  offline: "Offline",
  erro: "Erro",
  nao_configurado: "Não conectado",
};

export function SourceBadge({ status, syncedAt, error }: { status: SourceStatus; syncedAt: string; error?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[11px] text-fg-3" title={error}>
      <Pill tone={sourceTone(status)}>{SOURCE_LABEL[status]}</Pill>
      {status === "online" ? `sincronizado ${relTime(syncedAt)}` : error}
    </span>
  );
}

export function Stat({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-fg-3 text-[12px]">{label}</p>
      <p className="mt-0.5 text-[22px] font-semibold tracking-tight tnum">{value}</p>
      {sub && <p className="text-fg-3 text-[11.5px]">{sub}</p>}
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="grid place-items-center gap-2 rounded-2xl border border-dashed border-line-strong bg-surface-2 px-6 py-10 text-center">
      <p className="font-medium">{title}</p>
      <p className="text-fg-3 max-w-sm text-[13px]">{body}</p>
      {action}
    </div>
  );
}

/** `compact`: título de 24 px (MASTER §2.6). Só a Visão geral usa o grande. */
export function PageHead({ eyebrow, title, right, compact }: { eyebrow?: React.ReactNode; title: string; right?: React.ReactNode; compact?: boolean }) {
  return (
    <div className="flex flex-col gap-4 pb-5 pt-2 md:flex-row md:items-end md:justify-between md:pt-4">
      <div className="min-w-0">
        {eyebrow && <div className="mb-2">{eyebrow}</div>}
        <h1 className={cn("font-semibold leading-tight tracking-[-0.02em]", compact ? "text-[24px]" : "text-[28px] md:text-[34px]")}>{title}</h1>
      </div>
      {right}
    </div>
  );
}
