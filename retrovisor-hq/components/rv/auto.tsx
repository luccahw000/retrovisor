import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { AlertTriangle, CircleAlert, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import { Pill } from "@/components/hq/primitives";
import { DEMO } from "@/lib/sim";

/** Placa Mercosul (só visual): faixa azul "BRASIL" e o número em mono. */
export function Placa({ v, className }: { v: string; className?: string }) {
  return (
    <span className={cn("inline-flex flex-col overflow-hidden rounded-[6px] border border-fg/30 bg-white text-black shadow-sm", className)}>
      <span className="bg-[#1b4fa8] px-2 text-center text-[7px] font-bold leading-[10px] tracking-widest text-white">BRASIL</span>
      <span className="px-2.5 py-1 font-mono text-[15px] font-bold leading-none tracking-wider">{v}</span>
    </span>
  );
}

/** Selo da categoria da CNH, amarelo como a sinalização. */
export function Cat({ v }: { v: string }) {
  return <span className="inline-grid h-5 min-w-5 place-items-center rounded-md bg-[#f5b700] px-1 text-[11px] font-extrabold text-black">{v}</span>;
}

/** Cabeçalho de cada área: ícone, título, linha de pista tracejada e aviso de dados simulados. */
export function AreaHead({ icon: Icon, title, sub, right }: { icon: LucideIcon; title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="pb-4 pt-2 md:pt-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[#f5b700] text-black shadow-sm">
            <Icon className="size-6" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em]">{title}</h1>
            {sub && <p className="text-fg-3 text-[13px]">{sub}</p>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {right}
          <Pill tone="amber">{DEMO}</Pill>
        </div>
      </div>
      <div aria-hidden className="road mt-4" />
    </div>
  );
}

/** Abas por link (?aba=): rápido, sem estado no navegador. */
export function AreaTabs({ base, abas, atual }: { base: string; abas: { k: string; label: string }[]; atual: string }) {
  return (
    <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1 md:mb-4">
      {abas.map((a) => (
        <Link key={a.k} href={a.k === abas[0].k ? base : `${base}?aba=${a.k}`} scroll={false} className={cn("whitespace-nowrap rounded-full border px-4 py-2 text-[13px] font-medium transition-colors", a.k === atual ? "border-transparent bg-fg text-surface" : "border-line bg-surface text-fg-2 hover:text-fg")}>
          {a.label}
        </Link>
      ))}
    </div>
  );
}

/** Lista de barras horizontais com valor. */
export function BarraH({ itens, fmt = (n: number) => String(n), tone = "bg-accent" }: { itens: { nome: string; valor: number; extra?: string }[]; fmt?: (n: number) => string; tone?: string }) {
  const max = Math.max(1, ...itens.map((i) => i.valor));
  return (
    <ul className="space-y-3">
      {itens.map((i) => (
        <li key={i.nome}>
          <div className="mb-1 flex items-center justify-between gap-3 text-[13px]">
            <span className="truncate">{i.nome}</span>
            <span className="text-fg-2 tnum shrink-0">{fmt(i.valor)}{i.extra && <span className="text-fg-3"> · {i.extra}</span>}</span>
          </div>
          <div className="bg-surface-2 h-2 overflow-hidden rounded-full"><div className={cn("h-full rounded-full", tone)} style={{ width: `${(i.valor / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

/** Funil em degraus (largura proporcional). */
export function Funil({ etapas }: { etapas: { etapa: string; valor: number }[] }) {
  const max = etapas[0]?.valor || 1;
  return (
    <ul className="space-y-2">
      {etapas.map((e, i) => (
        <li key={e.etapa} className="flex items-center gap-3">
          <div className="bg-accent-2 relative flex h-11 items-center rounded-xl px-3" style={{ width: `${Math.max(28, (e.valor / max) * 100)}%` }}>
            <span className="bg-accent absolute inset-y-0 left-0 w-1 rounded-l-xl" />
            <span className="text-[13px] font-semibold tnum">{e.valor}</span>
          </div>
          <span className="text-fg-2 text-[12.5px]">
            {e.etapa}
            {i > 0 && <span className="text-fg-3 tnum"> · {Math.round((e.valor / etapas[i - 1].valor) * 100)}%</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Mapa de calor: dias x faixas de horário. */
export function Calor({ dias, faixas, v }: { dias: string[]; faixas: string[]; v: number[][] }) {
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-0 gap-1" style={{ gridTemplateColumns: `44px repeat(${faixas.length}, 1fr)` }}>
        <span />
        {faixas.map((f) => <span key={f} className="text-fg-3 text-center text-[10.5px]">{f}</span>)}
        {dias.map((d, di) => (
          <div key={d} className="contents">
            <span className="text-fg-3 self-center text-[11.5px]">{d}</span>
            {faixas.map((f, fi) => (
              <span key={f} title={`${d} ${f}: ${Math.round(v[di][fi] * 100)}% ocupado`} className="grid h-8 place-items-center rounded-md text-[10px] font-semibold tnum text-white" style={{ background: `color-mix(in srgb, var(--accent) ${Math.round(v[di][fi] * 100)}%, var(--surface-2))`, color: v[di][fi] > 0.5 ? "#fff" : "var(--fg-2)" }}>
                {Math.round(v[di][fi] * 100)}
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export type Alerta = { nivel: "crit" | "warn" | "info"; titulo: string; detalhe: string; href?: string };
const ALERTA = { crit: { Icon: CircleAlert, cls: "bg-crit-bg text-crit" }, warn: { Icon: AlertTriangle, cls: "bg-warn-bg text-warn" }, info: { Icon: Info, cls: "bg-accent-2 text-accent" } };

/** "Precisa de atenção hoje": cada item aponta para a área. */
export function Alertas({ itens }: { itens: Alerta[] }) {
  return (
    <ul className="space-y-2">
      {itens.map((a) => {
        const { Icon, cls } = ALERTA[a.nivel];
        const corpo = (
          <div className="flex items-start gap-3 rounded-2xl border border-line p-3 transition-colors hover:bg-surface-2">
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", cls)}><Icon className="size-4" /></span>
            <div className="min-w-0">
              <p className="text-[13px] font-medium">{a.titulo}</p>
              <p className="text-fg-3 text-[12px]">{a.detalhe}</p>
            </div>
          </div>
        );
        return <li key={a.titulo}>{a.href ? <Link href={a.href}>{corpo}</Link> : corpo}</li>;
      })}
    </ul>
  );
}
