"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CheckCircle2, ChevronLeft, ChevronRight, SkipForward } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Ocorrencia } from "@/lib/aulas";
import { Acoes } from "./acoes";
import { CameraPill, TipoPill } from "./bits";
import { Empty } from "@/components/hq/primitives";

type Erro = { id: string; titulo: string; t: [number, number] };
type Item = { aulaId: string; aluno: string; oc: Ocorrencia; erros: Erro[] };

const LEAD = 3; // segundos de folga antes do erro

function fmtT(s: number) {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

/** Fila de revisão: um clipe de 30 s por vez; a IA só manda o que tem dúvida. Atalho: N pula. */
export function Revisao({ itens }: { itens: Item[] }) {
  const [fila, setFila] = useState(itens);
  const [feitos, setFeitos] = useState(0);
  const total = itens.length;
  const atual = fila[0];
  const ref = useRef<HTMLVideoElement>(null);
  const [now, setNow] = useState(0);

  function avancar() {
    setFila((f) => f.slice(1));
    setFeitos((n) => n + 1);
  }
  function pular() {
    setFila((f) => (f.length > 1 ? [...f.slice(1), f[0]] : f));
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key.toLowerCase() === "n") pular();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => setNow(0), [atual?.oc.id]);

  if (!atual) {
    return (
      <Empty
        title={total ? "Fila vazia. Tudo revisado." : "Nada para revisar"}
        body={total ? `Você decidiu ${feitos} ocorrência(s). Cada “a IA errou” já virou teste para melhorar a detecção.` : "Quando a IA tiver dúvida, o clipe de 30 s aparece aqui."}
        action={<Link href="/relatorios" className="text-accent text-[13px] font-semibold">Ver relatório da aula →</Link>}
      />
    );
  }
  const { oc, aulaId } = atual;
  const r0 = oc.clipe.inicio;
  const span = Math.max(1, oc.clipe.fim - r0);
  const abs = r0 + now;
  // todos os erros que caem dentro deste clipe (pode ter mais de um)
  const erros = atual.erros.filter((e) => e.t[1] > r0 && e.t[0] < oc.clipe.fim).sort((a, b) => a.t[0] - b.t[0]);
  const pct = (t: number) => `${Math.min(100, Math.max(0, ((t - r0) / span) * 100))}%`;
  const irPara = (e: Erro) => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = Math.max(0, e.t[0] - LEAD - r0);
    v.play().catch(() => {});
  };
  const proximo = erros.find((e) => e.t[0] - LEAD > abs + 0.5);
  const anterior = [...erros].reverse().find((e) => e.t[0] - LEAD < abs - 1.5);

  return (
    <div className="grid gap-3 md:gap-4 xl:grid-cols-12">
      <section className="glass min-w-0 rounded-[var(--radius-card)] border p-3 md:p-4 xl:col-span-12">
        <video
          key={oc.clipe.arquivo}
          ref={ref}
          src={oc.clipe.arquivo}
          poster={oc.clipe.poster}
          controls
          autoPlay
          loop
          muted
          playsInline
          onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)}
          className="aspect-[32/9] w-full rounded-xl bg-black"
        />
        <div className="mt-3">
          <div
            className="relative h-9 cursor-pointer rounded-full bg-surface-2"
            onClick={(e) => {
              const r = e.currentTarget.getBoundingClientRect();
              if (ref.current) ref.current.currentTime = ((e.clientX - r.left) / r.width) * span;
            }}
            title="Clique para ir a este ponto"
          >
            {erros.map((e) => {
              const a = Math.max(r0, e.t[0]);
              const b = Math.min(oc.clipe.fim, e.t[1]);
              return (
                <button
                  key={e.id}
                  onClick={(ev) => {
                    ev.stopPropagation();
                    irPara(e);
                  }}
                  title={`${e.titulo} · ${fmtT(e.t[0] - r0)}`}
                  aria-label={`${e.titulo} em ${fmtT(e.t[0] - r0)}`}
                  className={cn("absolute inset-y-0.5 min-w-[7px] rounded-sm bg-red-500 transition-transform hover:scale-y-110", e.id === oc.id ? "opacity-100 ring-2 ring-red-300" : "opacity-80")}
                  style={{ left: pct(a), width: `${Math.max(0, ((b - a) / span) * 100)}%` }}
                />
              );
            })}
            <div className="pointer-events-none absolute -inset-y-1 w-0.5 rounded bg-fg" style={{ left: pct(abs) }} />
          </div>
          <div className="text-fg-3 mt-1.5 flex justify-between text-[11px] tnum">
            <span>0:00</span>
            <span>clipe de {fmtT(span)} · o erro marcado fica no meio</span>
            <span>{fmtT(span)}</span>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button onClick={() => anterior && irPara(anterior)} disabled={!anterior} className="inline-flex h-9 items-center gap-1 rounded-full border border-line px-3 text-[12.5px] font-semibold disabled:opacity-40">
            <ChevronLeft className="size-4" /> Erro anterior
          </button>
          <button onClick={() => proximo && irPara(proximo)} disabled={!proximo} className="inline-flex h-9 items-center gap-1 rounded-full bg-red-500 px-3.5 text-[12.5px] font-semibold text-white disabled:opacity-40">
            Próximo erro <ChevronRight className="size-4" />
          </button>
          <span className="text-fg-3 ml-1 text-[12px]">{erros.length} {erros.length === 1 ? "erro" : "erros"} neste clipe:</span>
          {erros.map((e) => (
            <button
              key={e.id}
              onClick={() => irPara(e)}
              title={e.titulo}
              className={cn("inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-semibold tnum", e.id === oc.id ? "border-red-500 bg-red-500/10" : "border-line hover:bg-surface-2")}
            >
              <i className="inline-block h-3 w-1.5 rounded-sm bg-red-500" /> {fmtT(e.t[0] - r0)}
            </button>
          ))}
        </div>
      </section>
      <section className="glass min-w-0 rounded-[var(--radius-card)] border p-5 xl:col-span-12">
        <p className="text-fg-3 mb-2 text-[12px] tnum">
          {feitos + 1} de {total} · {atual.aluno}
        </p>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <TipoPill o={oc} />
          <CameraPill camera={oc.camera} />
        </div>
        <h2 className="text-[18px] font-semibold leading-snug tracking-tight">{oc.titulo}</h2>
        <p className="text-fg-3 mt-1 text-[12.5px] tnum">no minuto {fmtT(oc.t[0])} · confiança da IA {Math.round(oc.confianca * 100)}%</p>
        <p className="text-fg-2 mt-3 text-[13px]">{oc.descricao}</p>
        <div className="mt-5">
          <Acoes aulaId={aulaId} oc={oc} size="lg" onDone={avancar} />
        </div>
        <button onClick={pular} className="text-fg-3 mt-4 inline-flex items-center gap-1.5 text-[12.5px] hover:text-fg">
          <SkipForward className="size-3.5" /> Pular (N)
        </button>
        <p className="text-fg-3 mt-4 flex items-center gap-1.5 text-[11.5px]">
          <CheckCircle2 className="size-3.5" /> “A IA errou” vira teste automático para melhorar a detecção.
        </p>
      </section>
    </div>
  );
}
