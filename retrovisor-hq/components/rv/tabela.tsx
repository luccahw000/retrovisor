"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Pill, type Tone } from "@/components/hq/primitives";

export type Col = {
  key: string;
  label: string;
  kind?: "text" | "brl" | "num" | "pill" | "placa" | "cat" | "pct" | "bar";
  align?: "right";
  tones?: Record<string, Tone>;
  /** só para kind "bar": valor máximo (100 por padrão) e cor */
  max?: number;
  tone?: "ok" | "warn" | "crit" | "accent";
};
type Cell = string | number | null;
export type Linha = Record<string, Cell>;

const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

function Placa({ v }: { v: string }) {
  return (
    <span className="inline-flex flex-col overflow-hidden rounded-[5px] border border-fg/30 bg-white text-black shadow-sm">
      <span className="bg-[#1b4fa8] px-1.5 text-center text-[6px] font-bold leading-[9px] tracking-widest text-white">BRASIL</span>
      <span className="px-2 py-0.5 font-mono text-[12px] font-bold leading-none tracking-wider">{v}</span>
    </span>
  );
}

function CatBadge({ v }: { v: string }) {
  return <span className="inline-grid h-5 min-w-5 place-items-center rounded-md bg-[#f5b700] px-1 text-[11px] font-extrabold text-black">{v}</span>;
}

function cell(c: Col, v: Cell) {
  if (v === null || v === undefined || v === "") return <span className="text-fg-3">—</span>;
  switch (c.kind) {
    case "brl": return <span className="tnum">{brl(Number(v))}</span>;
    case "num": return <span className="tnum">{Number(v).toLocaleString("pt-BR")}</span>;
    case "pct": return <span className="tnum">{v}%</span>;
    case "placa": return <Placa v={String(v)} />;
    case "cat": return <CatBadge v={String(v)} />;
    case "pill": return <Pill tone={c.tones?.[String(v)] ?? "gray"}>{String(v)}</Pill>;
    case "bar": {
      const p = Math.max(0, Math.min(100, (Number(v) / (c.max ?? 100)) * 100));
      const cor = c.tone === "crit" ? "bg-crit" : c.tone === "warn" ? "bg-warn" : c.tone === "ok" ? "bg-ok" : "bg-accent";
      return (
        <span className="flex items-center gap-2">
          <span className="bg-surface-2 h-1.5 w-20 overflow-hidden rounded-full"><span className={cn("block h-full rounded-full", cor)} style={{ width: `${p}%` }} /></span>
          <span className="text-fg-2 tnum text-[12px]">{v}{c.max ? "" : "%"}</span>
        </span>
      );
    }
    default: return <span>{String(v)}</span>;
  }
}

/** Tabela rápida: busca, filtro por chips, "ver mais" e botão opcional de copiar mensagem (campo `msg` da linha). */
export function Tabela({ cols, rows, busca = [], filtro, copiar, remover, vazio = "Nada por aqui.", passo = 12 }: {
  cols: Col[]; rows: Linha[]; busca?: string[]; filtro?: { key: string; label: string }; copiar?: string; remover?: string; vazio?: string; passo?: number;
}) {
  const router = useRouter();
  async function apagar(uid: string) {
    if (!window.confirm("Remover este lançamento?")) return;
    const r = await fetch(`/api/dados/${remover}?id=${encodeURIComponent(uid)}`, { method: "DELETE" });
    if (r.ok) { toast.success("Removido."); router.refresh(); } else toast.error("Não consegui remover.");
  }
  const [q, setQ] = useState("");
  const [f, setF] = useState<string>("");
  const [n, setN] = useState(passo);
  const [copiado, setCopiado] = useState<number | null>(null);

  const opcoes = useMemo(() => {
    if (!filtro) return [];
    const c = new Map<string, number>();
    rows.forEach((r) => c.set(String(r[filtro.key]), (c.get(String(r[filtro.key])) ?? 0) + 1));
    return [...c.entries()];
  }, [rows, filtro]);

  const vis = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter((r) => (!f || String(r[filtro!.key]) === f) && (!t || busca.some((k) => String(r[k] ?? "").toLowerCase().includes(t))));
  }, [rows, q, f, busca, filtro]);

  return (
    <div>
      {(busca.length > 0 || filtro) && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {busca.length > 0 && (
            <label className="relative">
              <Search className="text-fg-3 pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2" />
              <input value={q} onChange={(e) => { setQ(e.target.value); setN(passo); }} placeholder="Buscar" className="h-9 w-48 rounded-full border border-line bg-surface-2 pl-9 pr-3 text-[13px] md:w-60" />
            </label>
          )}
          {filtro && (
            <div className="flex flex-wrap gap-1.5">
              <button onClick={() => { setF(""); setN(passo); }} className={cn("rounded-full border px-3 py-1 text-[12px]", !f ? "border-accent bg-accent-2 text-accent" : "border-line text-fg-2")}>Todos ({rows.length})</button>
              {opcoes.map(([o, c]) => (
                <button key={o} onClick={() => { setF(o); setN(passo); }} className={cn("rounded-full border px-3 py-1 text-[12px]", f === o ? "border-accent bg-accent-2 text-accent" : "border-line text-fg-2")}>{o} ({c})</button>
              ))}
            </div>
          )}
        </div>
      )}
      {vis.length === 0 ? (
        <p className="text-fg-3 py-8 text-center text-[13px]">{vazio}</p>
      ) : (
        <div className="-mx-2 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-[13px]">
            <thead>
              <tr>
                {cols.map((c) => <th key={c.key} scope="col" className={cn("text-fg-3 px-2 pb-3 text-[10.5px] font-semibold uppercase tracking-[0.06em]", c.align === "right" && "text-right")}>{c.label}</th>)}
                {(copiar || remover) && <th className="w-16" />}
              </tr>
            </thead>
            <tbody>
              {vis.slice(0, n).map((r, i) => (
                <tr key={i} className="h-12 transition-colors hover:bg-surface-2">
                  {cols.map((c) => <td key={c.key} className={cn("px-2 first:rounded-l-xl last:rounded-r-xl", c.align === "right" && "text-right")}>{cell(c, r[c.key])}</td>)}
                  {(copiar || remover) && (
                    <td className="whitespace-nowrap px-1 text-right">
                      {remover && r.uid && (
                        <button aria-label="Remover" title="Remover (lançado por você)" onClick={() => apagar(String(r.uid))} className="text-fg-3 hover:text-crit inline-grid size-8 place-items-center rounded-full">
                          <Trash2 className="size-4" />
                        </button>
                      )}
                      {copiar && (
                      <button
                        aria-label={copiar}
                        title={copiar}
                        onClick={async () => {
                          try { await navigator.clipboard.writeText(String(r.msg ?? "")); setCopiado(i); toast.success("Mensagem copiada. Cole no WhatsApp."); setTimeout(() => setCopiado(null), 1500); } catch { toast.error("Não consegui copiar."); }
                        }}
                        className="text-fg-3 hover:text-accent grid size-8 place-items-center rounded-full"
                      >
                        {copiado === i ? <Check className="size-4 text-ok" /> : <Copy className="size-4" />}
                      </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {vis.length > n && (
        <button onClick={() => setN((x) => x + passo)} className="text-accent mt-3 text-[12.5px] font-semibold">Ver mais ({vis.length - n})</button>
      )}
    </div>
  );
}
