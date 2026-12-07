import type { LucideIcon } from "lucide-react";
import { cn, fmt } from "@/lib/utils";
import { Delta } from "./primitives";

// Kit de componentes do design system (design-system/reeves-hq/MASTER.md §3).
// Peças da R1 (dashboard) e R2 (cards). Server components: nenhum estado, só marcação.

/** Cor de série e de ícone (MASTER §2.4 e §2.2). */
export type KitTone = "blue" | "green" | "orange" | "violet" | "cyan" | "rose" | "amber" | "gray";

const TEXT: Record<KitTone, string> = {
  blue: "text-tag-blue",
  green: "text-tag-green",
  orange: "text-tag-orange",
  violet: "text-tag-violet",
  cyan: "text-tag-cyan",
  rose: "text-tag-rose",
  amber: "text-tag-amber",
  gray: "text-tag-gray",
};
const BAR: Record<KitTone, string> = {
  blue: "bg-chart-1",
  green: "bg-chart-2",
  orange: "bg-chart-3",
  violet: "bg-chart-4",
  cyan: "bg-chart-5",
  rose: "bg-tag-rose",
  amber: "bg-tag-amber",
  gray: "bg-tag-gray",
};
export const STROKE: Record<KitTone, string> = {
  blue: "var(--chart-1)",
  green: "var(--chart-2)",
  orange: "var(--chart-3)",
  violet: "var(--chart-4)",
  cyan: "var(--chart-5)",
  rose: "var(--tag-rose)",
  amber: "var(--tag-amber)",
  gray: "var(--tag-gray)",
};

/* ---------- KPI (R1) ---------- */

/**
 * Card de KPI da R1: rótulo, ícone colorido sem fundo, número, chip de variação e legenda
 * "vs. período anterior". `delta` em %, `invert` quando cair é bom.
 */
export function KpiCard({
  label,
  icon: Icon,
  tone = "blue",
  value,
  unit,
  delta,
  invert,
  legend,
  className,
}: {
  label: string;
  icon?: LucideIcon;
  tone?: KitTone;
  value: React.ReactNode;
  unit?: string;
  delta?: number | null;
  invert?: boolean;
  legend?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0 glass rounded-[var(--radius-card)] border p-5", className)}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-fg-2 text-[13.5px] font-medium">{label}</p>
        {Icon && <Icon aria-hidden className={cn("size-[18px] shrink-0", TEXT[tone])} />}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <p className="text-[28px] font-semibold leading-none tracking-[-0.02em] tnum">
          {value}
          {unit && <span className="text-fg-3 ml-0.5 text-[15px] font-medium">{unit}</span>}
        </p>
        {typeof delta === "number" && <Delta value={delta} invert={invert} />}
      </div>
      {legend && <p className="text-fg-3 mt-2 text-[11.5px]">{legend}</p>}
    </section>
  );
}

/** Faixa de KPIs: 4 colunas no desktop, 2×2 no celular, gap fixo de 16 (12 no celular). */
export function KpiRow({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">{children}</div>;
}

/* ---------- Barra segmentada (sub-card da R1) ---------- */

export type Segment = { label: string; value: number; tone: KitTone; icon?: LucideIcon };

/**
 * Sub-card "Customers" da R1: cada segmento com ícone, número, rótulo e barra grossa colorida.
 * A largura de cada coluna é proporcional ao valor (com mínimo para o rótulo caber).
 */
export function SegmentBar({ title, segments, className }: { title?: string; segments: Segment[]; className?: string }) {
  const total = segments.reduce((s, x) => s + x.value, 0);
  return (
    <div className={cn("rounded-[var(--radius-inner)] border border-line p-4", className)}>
      {title && <p className="mb-3 text-[13px] font-semibold">{title}</p>}
      <div className="flex gap-3 divide-x divide-line">
        {segments.map((s, i) => {
          const share = total ? s.value / total : 1 / segments.length;
          return (
            <div key={s.label} className={cn("min-w-[88px]", i > 0 && "pl-3")} style={{ flexGrow: Math.max(share, 0.12), flexBasis: 0 }}>
              <p className="flex items-center gap-1.5 text-[18px] font-semibold tnum">
                {s.icon && <s.icon aria-hidden className={cn("size-4", TEXT[s.tone])} />}
                {fmt(s.value)}
              </p>
              <p className="text-fg-3 truncate text-[11.5px]">{s.label}</p>
              {/* Sem dado nenhum, a barra fica cinza: cor só quando há o que mostrar. */}
              <div className={cn("mt-2.5 h-1.5 rounded-full", total ? BAR[s.tone] : "bg-line-strong")} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Barras em pílula com destaque (R1 "Most Day Active") ---------- */

/** Colunas em pílula cinza; a maior (ou `highlight`) fica no acento, com o valor em cima. */
export function PillBars({
  data,
  highlight,
  height = 132,
  tone = "blue",
}: {
  data: { label: string; value: number }[];
  highlight?: number;
  height?: number;
  tone?: KitTone;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const hi = highlight ?? data.reduce((b, d, i) => (d.value > data[b].value ? i : b), 0);
  return (
    <div>
      <div className="flex items-end justify-between gap-2" style={{ height }}>
        {data.map((d, i) => (
          <div key={d.label} className="relative flex h-full flex-1 flex-col items-center justify-end">
            {i === hi && <span className="mb-1.5 text-[12px] font-semibold tnum">{fmt(d.value)}</span>}
            <div
              title={`${d.label}: ${fmt(d.value)}`}
              className={cn("w-full max-w-[28px] rounded-full", i === hi ? BAR[tone] : "bg-tag-gray-bg dark:bg-white/[0.07]")}
              // Como na R1: toda barra tem corpo (mínimo de 35% da altura); a destacada carrega o valor.
              style={{ height: `${(0.35 + 0.65 * (d.value / max)) * (height - 26)}px` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between gap-2">
        {data.map((d, i) => (
          <span key={d.label} className={cn("flex-1 text-center text-[11.5px]", i === hi ? cn("font-semibold", TEXT[tone]) : "text-fg-3")}>
            {d.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- Gauge radial de tracinhos (R1 "Repeat Customer Rate") ---------- */

/** Arco de 240° em tracinhos; os da parte cheia em degradê da cor, o resto em cinza. */
export function TickGauge({
  value,
  max = 100,
  label,
  caption,
  tone = "green",
  size = 200,
  ticks = 44,
}: {
  value: number;
  max?: number;
  label?: React.ReactNode;
  caption?: React.ReactNode;
  tone?: KitTone;
  size?: number;
  ticks?: number;
}) {
  const pct = Math.max(0, Math.min(1, value / max));
  const r = size / 2 - 6;
  const c = size / 2;
  const start = 150; // graus: começa embaixo à esquerda
  const sweep = 240;
  const filled = Math.round(pct * ticks);
  return (
    <div className="relative mx-auto" style={{ width: size, height: size * 0.78 }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        {Array.from({ length: ticks }, (_, i) => {
          const a = ((start + (sweep * i) / (ticks - 1)) * Math.PI) / 180;
          const len = i < filled ? 16 : 12;
          const x1 = c + Math.cos(a) * r;
          const y1 = c + Math.sin(a) * r;
          const x2 = c + Math.cos(a) * (r - len);
          const y2 = c + Math.sin(a) * (r - len);
          const on = i < filled;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              strokeWidth={3.2}
              strokeLinecap="round"
              stroke={on ? STROKE[tone] : "var(--line-strong)"}
              strokeOpacity={on ? 0.35 + 0.65 * (i / Math.max(1, filled)) : 0.7}
            />
          );
        })}
      </svg>
      <div className="absolute inset-x-0 top-[34%] text-center">
        <p className="text-[34px] font-semibold leading-none tracking-[-0.02em] tnum">{label ?? `${Math.round(pct * 100)}%`}</p>
        {caption && <p className="text-fg-3 mt-1.5 text-[11.5px]">{caption}</p>}
      </div>
    </div>
  );
}

/* ---------- KPI com sparkline (R2) ---------- */

/** Card de KPI da R2: rótulo com sufixo apagado, valor, variação e sparkline colorida com ponto e %. */
export function SparkKpi({
  label,
  suffix,
  value,
  delta,
  legend,
  series,
  tone = "blue",
}: {
  label: string;
  suffix?: string;
  value: React.ReactNode;
  delta?: number | null;
  legend?: string;
  series: number[];
  tone?: KitTone;
}) {
  const w = 96;
  const h = 44;
  const max = Math.max(1, ...series);
  const min = Math.min(0, ...series);
  const pts = series.map((v, i) => [(i / Math.max(1, series.length - 1)) * w, h - 6 - ((v - min) / (max - min || 1)) * (h - 14)]);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const peak = pts.reduce((b, p, i) => (series[i] > series[b] ? i : b), 0);
  const id = `spark-${tone}-${label.replace(/\W/g, "")}`;
  return (
    <section className="min-w-0 glass rounded-[var(--radius-card)] border p-5">
      <p className="text-[13.5px] font-medium">
        {label}
        {suffix && <span className="text-fg-3 font-normal"> / {suffix}</span>}
      </p>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[26px] font-semibold leading-none tracking-[-0.02em] tnum">{value}</p>
          {typeof delta === "number" && (
            <p className="mt-2 flex items-center gap-1.5 text-[11.5px]">
              <span className={cn("grid size-3.5 place-items-center rounded-[4px] text-[9px] font-bold text-white", delta >= 0 ? "bg-ok" : "bg-crit")}>
                {delta >= 0 ? "↑" : "↓"}
              </span>
              <span className={cn("font-semibold tnum", delta >= 0 ? "text-ok" : "text-crit")}>
                {delta >= 0 ? "+" : ""}
                {delta.toLocaleString("pt-BR")}%
              </span>
              <span className="text-fg-3">{legend ?? "semana passada"}</span>
            </p>
          )}
          {typeof delta !== "number" && legend && <p className="text-fg-3 mt-2 text-[11.5px]">{legend}</p>}
        </div>
        {series.length > 1 && (
          <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0 overflow-visible" aria-hidden>
            <defs>
              <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={STROKE[tone]} stopOpacity={0.22} />
                <stop offset="100%" stopColor={STROKE[tone]} stopOpacity={0} />
              </linearGradient>
            </defs>
            <path d={`${line} L${w},${h} L0,${h} Z`} fill={`url(#${id})`} />
            <path d={line} fill="none" stroke={STROKE[tone]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            <line x1={pts[peak][0]} x2={pts[peak][0]} y1={pts[peak][1]} y2={h} stroke={STROKE[tone]} strokeOpacity={0.25} strokeDasharray="2 2" />
            <circle cx={pts[peak][0]} cy={pts[peak][1]} r={3.5} fill="var(--surface)" stroke={STROKE[tone]} strokeWidth={2} />
          </svg>
        )}
      </div>
    </section>
  );
}

/* ---------- Tabela (R1 "Best Selling Products") ---------- */

export type Column<T> = {
  key: string;
  label: string;
  align?: "left" | "right";
  className?: string;
  render: (row: T) => React.ReactNode;
};

/** Cabeçalho em CAPS cinza, linhas de ~56 px sem zebra, número tabular. */
export function DataTable<T>({ columns, rows, rowKey, empty }: { columns: Column<T>[]; rows: T[]; rowKey: (r: T) => string; empty?: string }) {
  if (!rows.length) return <p className="text-fg-3 py-8 text-center text-[13px]">{empty ?? "Nada para mostrar."}</p>;
  return (
    <div className="-mx-2 overflow-x-auto">
      <table className="w-full min-w-[560px] text-left text-[13px]">
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={cn("text-fg-3 px-2 pb-3 text-[10.5px] font-semibold uppercase tracking-[0.06em]", c.align === "right" && "text-right", c.className)}
              >
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={rowKey(r)} className="h-14 transition-colors hover:bg-surface-2">
              {columns.map((c) => (
                <td key={c.key} className={cn("px-2 tnum first:rounded-l-xl last:rounded-r-xl", c.align === "right" && "text-right", c.className)}>
                  {c.render(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Valor colorido com seta, como a coluna de receita da R1. */
export function TrendValue({ value, up }: { value: React.ReactNode; up: boolean | null }) {
  return (
    <span className={cn("inline-flex items-center gap-1 font-medium tnum", up === null ? "text-fg-2" : up ? "text-ok" : "text-crit")}>
      {up !== null && <span aria-hidden>{up ? "↑" : "↓"}</span>}
      {value}
    </span>
  );
}

/* ---------- Layout (MASTER §4) ---------- */

/** Linha principal da R1: herói (8/12) e coluna lateral (4/12) empilhada, alinhados no topo. */
export function MainRow({ hero, side }: { hero: React.ReactNode; side: React.ReactNode }) {
  return (
    <div className="grid gap-3 md:gap-4 xl:grid-cols-12 xl:items-stretch">
      <div className="min-w-0 xl:col-span-8 [&>section]:h-full">{hero}</div>
      <div className="flex min-w-0 flex-col gap-3 md:gap-4 xl:col-span-4 [&>section:only-child]:flex-1">{side}</div>
    </div>
  );
}

/** Pilha vertical com o gap padrão entre as linhas de uma tela. */
export function Stack({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex flex-col gap-3 md:gap-4", className)}>{children}</div>;
}

/* ---------- Card herói (R1 "Total Profit") ---------- */

/**
 * Número grande à esquerda (com variação e legenda) e o gráfico à direita; `footer` recebe o
 * sub-card (ex.: SegmentBar). `min-w-0` nos filhos impede o recharts de estourar a coluna.
 */
export function HeroCard({
  title,
  action,
  value,
  delta,
  invert,
  legend,
  chart,
  footer,
}: {
  title: string;
  action?: React.ReactNode;
  value: React.ReactNode;
  delta?: number | null;
  invert?: boolean;
  legend?: React.ReactNode;
  chart: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <section className="min-w-0 glass rounded-[var(--radius-card)] border p-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,200px)_minmax(0,1fr)] lg:items-end [&>*]:min-w-0">
        <div>
          <p className="text-[34px] font-semibold leading-none tracking-[-0.02em] tnum">{value}</p>
          <p className="mt-2 flex flex-wrap items-center gap-2 text-[12px]">
            {typeof delta === "number" && <Delta value={delta} invert={invert} />}
            {legend && <span className="text-fg-3">{legend}</span>}
          </p>
        </div>
        <div>{chart}</div>
      </div>
      {footer && <div className="mt-5">{footer}</div>}
    </section>
  );
}
