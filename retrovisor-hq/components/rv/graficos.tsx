"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

type Serie = { key: string; label: string; color: string };
type Row = Record<string, string | number | null>;

const tick = { fontSize: 11, fill: "var(--fg-3)" };
const tip = { borderRadius: 12, border: "1px solid var(--line)", background: "var(--surface)", fontSize: 12 };

/** Linhas em área (até 3 séries). `money` formata o tooltip em R$. */
export function Tendencia({ data, series, money, height = 230 }: { data: Row[]; series: Serie[]; money?: boolean; height?: number }) {
  const fmt = (v: unknown) => (money ? Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }) : String(v));
  return (
    <div className="w-full min-w-0" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 6, left: 0, bottom: 0 }}>
          <defs>
            {series.map((s) => (
              <linearGradient key={s.key} id={`g-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity={0.22} />
                <stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis dataKey="x" tickLine={false} axisLine={false} tick={tick} />
          <YAxis tickLine={false} axisLine={false} tick={tick} tickFormatter={(v) => (money ? `${Math.round(Number(v) / 1000)}k` : String(v))} width={money ? 38 : 30} />
          <Tooltip contentStyle={tip} formatter={(v, n) => [fmt(v), n]} />
          {series.map((s, i) => (
            <Area key={s.key} isAnimationActive={false} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} strokeDasharray={i > 0 && series.length > 1 && s.color === "var(--idle)" ? "4 4" : undefined} fill={i === 0 ? `url(#g-${s.key})` : "transparent"} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Barras agrupadas ou empilhadas. */
export function Barras({ data, series, stacked, money, height = 230 }: { data: Row[]; series: Serie[]; stacked?: boolean; money?: boolean; height?: number }) {
  return (
    <div className="w-full min-w-0" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }} barCategoryGap="26%">
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis dataKey="x" tickLine={false} axisLine={false} tick={tick} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={tick} width={money ? 38 : 30} tickFormatter={(v) => (money ? `${Math.round(Number(v) / 1000)}k` : String(v))} />
          <Tooltip cursor={{ fill: "var(--surface-2)" }} contentStyle={tip} formatter={(v, n) => [money ? Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }) : v, n]} />
          {series.map((s, i) => (
            <Bar key={s.key} isAnimationActive={false} dataKey={s.key} name={s.label} fill={s.color} stackId={stacked ? "a" : undefined} radius={stacked ? (i === series.length - 1 ? [6, 6, 0, 0] : 0) : [6, 6, 0, 0]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Rosca com legenda ao lado. */
export function Rosca({ data, centro, sub, unit = "" }: { data: { name: string; value: number; color: string }[]; centro?: string; sub?: string; unit?: string }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative size-[150px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" innerRadius={52} outerRadius={72} paddingAngle={2} stroke="none" isAnimationActive={false}>
              {data.map((d) => (
                <Cell key={d.name} fill={d.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="text-[22px] font-semibold leading-none tnum">{centro ?? total}</p>
            {sub && <p className="text-fg-3 mt-1 text-[10.5px]">{sub}</p>}
          </div>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-2 text-[12.5px]">
        {data.map((d) => (
          <li key={d.name} className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <i className="size-2.5 rounded-full" style={{ background: d.color }} />
              {d.name}
            </span>
            <span className="text-fg-2 tnum">{d.value}{unit}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
