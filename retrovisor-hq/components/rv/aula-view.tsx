"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Film, Play, Scissors } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Aula, Ocorrencia } from "@/lib/aulas";
import { Acoes } from "./acoes";
import { CameraPill, StatusPill, TipoPill } from "./bits";

function fmtT(s: number) {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

const LEAD = 3; // segundos de folga antes do erro
const TAIL = 2; // e depois

/** Player da aula: replay de 30 s ou aula completa, com o momento exato de cada erro em vermelho e atalhos para pular direto até ele. */
export function AulaView({ aula }: { aula: Aula }) {
  const first = aula.ocorrencias.find((o) => o.status === "pendente") ?? aula.ocorrencias[0];
  const [selId, setSelId] = useState<string | undefined>(first?.id);
  const [mode, setMode] = useState<"clipe" | "aula">("clipe");
  const [now, setNow] = useState(0);
  const [soErros, setSoErros] = useState(false);
  const ref = useRef<HTMLVideoElement>(null);

  const sel = aula.ocorrencias.find((o) => o.id === selId);
  const base = mode === "clipe" && sel ? sel.clipe.inicio : 0;
  const src = mode === "clipe" && sel ? sel.clipe.arquivo : aula.video;
  const abs = base + now;

  const dur = aula.duracao_s;
  const r0 = base;
  const r1 = mode === "clipe" && sel ? sel.clipe.fim : dur;
  const span = Math.max(1, r1 - r0);

  // erros que caem na janela do player (um replay pode pegar mais de um)
  const erros = aula.ocorrencias
    .filter((o) => o.status !== "rejeitada" && o.t[1] > r0 && o.t[0] < r1)
    .sort((a, b) => a.t[0] - b.t[0]);
  const pctR = (t: number) => `${Math.min(100, Math.max(0, ((t - r0) / span) * 100))}%`;
  const rel = (t: number) => fmtT(Math.max(0, t - r0));

  // trechos do modo "só os erros": cada erro com folga, fundindo os que se sobrepõem
  const trechos = erros.reduce<[number, number][]>((acc, o) => {
    const a = Math.max(r0, o.t[0] - LEAD);
    const b = Math.min(r1, o.t[1] + TAIL);
    const ult = acc[acc.length - 1];
    if (ult && a <= ult[1]) ult[1] = Math.max(ult[1], b);
    else acc.push([a, b]);
    return acc;
  }, []);

  useEffect(() => {
    setNow(0);
    const v = ref.current;
    if (!v) return;
    if (mode === "aula" && sel) v.currentTime = Math.max(0, sel.t[0] - LEAD);
  }, [src, mode, sel]);

  function pick(o: Ocorrencia) {
    setSelId(o.id);
    setMode("clipe");
    ref.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function seekAbs(t: number) {
    const v = ref.current;
    if (!v) return;
    v.currentTime = Math.max(0, t - base);
  }

  function irPara(o: Ocorrencia) {
    seekAbs(Math.max(r0, o.t[0] - LEAD));
    ref.current?.play().catch(() => {});
  }

  const proximo = erros.find((o) => o.t[0] - LEAD > abs + 0.5);
  const anterior = [...erros].reverse().find((o) => o.t[0] - LEAD < abs - 1.5);

  function onTime(e: React.SyntheticEvent<HTMLVideoElement>) {
    const v = e.currentTarget;
    setNow(v.currentTime);
    if (!soErros || v.paused || v.seeking) return;
    const t = base + v.currentTime;
    if (trechos.some(([a, b]) => t >= a && t <= b)) return;
    const prox = trechos.find(([a]) => a > t);
    if (prox) v.currentTime = prox[0] - base;
    else v.pause();
  }

  function alternarSoErros() {
    const lig = !soErros;
    setSoErros(lig);
    const v = ref.current;
    if (lig && v) {
      const t = base + v.currentTime;
      if (!trechos.some(([a, b]) => t >= a && t <= b)) {
        const prox = trechos.find(([a]) => a > t) ?? trechos[0];
        if (prox) v.currentTime = prox[0] - base;
      }
      v.play().catch(() => {});
    }
  }

  return (
    <div className="grid gap-3 md:gap-4 xl:grid-cols-12 xl:items-start">
      <section className="glass min-w-0 overflow-hidden rounded-[var(--radius-card)] border p-3 md:p-4 xl:col-span-12">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex rounded-full border border-line bg-surface-2 p-0.5 text-[12.5px] font-semibold">
            <button onClick={() => setMode("clipe")} disabled={!sel} className={cn("flex items-center gap-1.5 rounded-full px-3.5 py-1.5", mode === "clipe" ? "bg-surface text-fg shadow-sm" : "text-fg-3")}>
              <Play className="size-3.5" /> Replay 30 s
            </button>
            <button onClick={() => setMode("aula")} className={cn("flex items-center gap-1.5 rounded-full px-3.5 py-1.5", mode === "aula" ? "bg-surface text-fg shadow-sm" : "text-fg-3")}>
              <Film className="size-3.5" /> Aula completa
            </button>
          </div>
          {sel && <p className="text-fg-3 text-[12px]">{sel.titulo} · {fmtT(sel.t[0])}</p>}
        </div>

        <video
          key={src}
          ref={ref}
          src={src}
          controls
          playsInline
          preload="metadata"
          autoPlay={mode === "clipe"}
          onTimeUpdate={onTime}
          className="aspect-[32/9] w-full rounded-xl bg-black"
        />

        <div className="mt-3">
          <div
            className="relative h-9 cursor-pointer rounded-full bg-surface-2"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              seekAbs(r0 + ((e.clientX - r.left) / r.width) * span);
            }}
            title="Clique para ir a este ponto"
          >
            {mode === "aula" && (
              <div className="absolute inset-y-1.5 rounded-full bg-tag-blue-bg" style={{ left: pctR(aula.rua_a_partir_de_s), width: `${((aula.rua_ate_s - aula.rua_a_partir_de_s) / span) * 100}%` }} />
            )}
            {/* barras vermelhas: o momento exato de cada erro */}
            {erros.map((o) => {
              const a = Math.max(r0, o.t[0]);
              const b = Math.min(r1, o.t[1]);
              return (
                <button
                  key={o.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    irPara(o);
                  }}
                  aria-label={`${o.titulo} em ${rel(o.t[0])}`}
                  title={`${o.titulo} · ${rel(o.t[0])}`}
                  className={cn("absolute inset-y-0.5 min-w-[7px] rounded-sm bg-red-500 transition-transform hover:scale-y-110", o.id === selId ? "opacity-100 ring-2 ring-red-300" : "opacity-80")}
                  style={{ left: pctR(a), width: `${Math.max(0, ((b - a) / span) * 100)}%` }}
                />
              );
            })}
            <div className="pointer-events-none absolute -inset-y-1 w-0.5 rounded bg-fg" style={{ left: pctR(abs) }} />
          </div>
          <div className="text-fg-3 mt-1.5 flex justify-between text-[11px] tnum">
            <span>{fmtT(0)}</span>
            {mode === "aula" ? (
              <span className="flex items-center gap-1.5">
                <i className="inline-block size-2 rounded-sm bg-tag-blue-bg ring-1 ring-tag-blue/40" /> rua visível ({fmtT(aula.rua_a_partir_de_s)}–{fmtT(aula.rua_ate_s)})
              </span>
            ) : (
              <span>replay de {fmtT(span)}</span>
            )}
            <span>{fmtT(span)}</span>
          </div>
        </div>

        {/* atalhos: pular direto para onde errou */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button onClick={() => anterior && irPara(anterior)} disabled={!anterior} className="inline-flex h-9 items-center gap-1 rounded-full border border-line px-3 text-[12.5px] font-semibold disabled:opacity-40">
            <ChevronLeft className="size-4" /> Erro anterior
          </button>
          <button onClick={() => proximo && irPara(proximo)} disabled={!proximo} className="inline-flex h-9 items-center gap-1 rounded-full bg-red-500 px-3.5 text-[12.5px] font-semibold text-white disabled:opacity-40">
            Próximo erro <ChevronRight className="size-4" />
          </button>
          <button
            onClick={alternarSoErros}
            disabled={!erros.length}
            aria-pressed={soErros}
            className={cn("inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-semibold disabled:opacity-40", soErros ? "border-red-500 bg-red-500/10 text-red-500" : "border-line")}
          >
            <Scissors className="size-4" /> Só os erros{soErros ? " · ligado" : ""}
          </button>
          <span className="text-fg-3 ml-1 text-[12px]">
            {erros.length ? `${erros.length} ${erros.length === 1 ? "erro" : "erros"} ${mode === "clipe" ? "neste replay" : "na aula"}:` : "Nenhum erro neste trecho"}
          </span>
          {erros.map((o) => (
            <button
              key={o.id}
              onClick={() => irPara(o)}
              title={o.titulo}
              className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-semibold tnum", o.id === selId ? "border-red-500 bg-red-500/10" : "border-line hover:bg-surface-2")}
            >
              <i className="inline-block h-3 w-1.5 rounded-sm bg-red-500" /> {rel(o.t[0])}
            </button>
          ))}
        </div>
      </section>

      {sel && (
        <section className="glass rounded-[var(--radius-card)] border p-5 xl:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <TipoPill o={sel} />
                <StatusPill status={sel.status} categoria={sel.categoria} />
                <CameraPill camera={sel.camera} />
                <span className="text-fg-3 text-[12px] tnum">confiança da IA {Math.round(sel.confianca * 100)}%</span>
              </div>
              <h3 className="text-[16px] font-semibold tracking-tight">{sel.titulo}</h3>
              <p className="text-fg-2 mt-1 max-w-[62ch] text-[13px]">{sel.descricao}</p>
              {sel.contestacao && (
                <p className="mt-2 rounded-xl bg-tag-violet-bg px-3 py-2 text-[12.5px] text-tag-violet">
                  Contestação do {sel.contestacao.por}: “{sel.contestacao.motivo}”
                  {sel.contestacao.resolucao && ` · ${sel.contestacao.resolucao === "aceita" ? "aceita" : "mantida"}`}
                </p>
              )}
            </div>
            <Acoes aulaId={aula.id} oc={sel} />
          </div>
        </section>
      )}

      <aside className="glass min-w-0 rounded-[var(--radius-card)] border p-4 xl:col-span-4">
        <h2 className="mb-3 px-1 text-[15px] font-semibold tracking-tight">Ocorrências ({aula.ocorrencias.length})</h2>
        <ul className="max-h-[640px] space-y-1.5 overflow-y-auto pr-1">
          {aula.ocorrencias.map((o) => (
            <li key={o.id}>
              <button
                onClick={() => pick(o)}
                className={cn("flex w-full items-center gap-3 rounded-2xl border p-2 text-left transition-colors", o.id === selId ? "border-accent bg-accent-2" : "border-transparent hover:bg-surface-2")}
              >
                <img src={o.clipe.poster} alt="" loading="lazy" className="h-12 w-[86px] shrink-0 rounded-lg bg-black object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium">{o.titulo}</p>
                  <p className="text-fg-3 mt-0.5 flex items-center gap-2 text-[11.5px] tnum">
                    {fmtT(o.t[0])} <StatusPill status={o.status} categoria={o.categoria} />
                  </p>
                </div>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}
