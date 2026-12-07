"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Flag, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Ocorrencia } from "@/lib/aulas";

type Acao = "confirmar" | "ia_errou" | "contestar" | "aceitar_contestacao" | "manter";

const MOTIVOS_IA = ["Eu olhei o retrovisor / estava atento", "Não houve infração", "Câmera leu errado", "Luz ou ângulo atrapalhou"];
const MOTIVOS_CONTESTAR = ["Eu estava olhando o retrovisor", "O sinal estava aberto/amarelo", "Não houve infração", "Câmera leu errado"];

export async function enviarAcao(aulaId: string, ocId: string, acao: Acao, motivo?: string, por?: "aluno" | "instrutor") {
  const r = await fetch(`/api/aulas/${aulaId}/ocorrencias/${ocId}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ acao, motivo, por }),
  });
  if (!r.ok) {
    const e = (await r.json().catch(() => ({}))) as { erro?: string };
    throw new Error(e.erro ?? "Não consegui salvar.");
  }
}

const btn = "inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-semibold transition-colors disabled:opacity-50";

/** Botões conforme o estado da ocorrência. `onDone` deixa a tela de revisão avançar sozinha. */
export function Acoes({ aulaId, oc, onDone, size = "md" }: { aulaId: string; oc: Ocorrencia; onDone?: (acao: Acao) => void; size?: "md" | "lg" }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<null | "ia_errou" | "contestar">(null);
  const [motivo, setMotivo] = useState("");
  const big = size === "lg" ? "!h-11 !px-5 !text-[13.5px]" : "";

  async function go(acao: Acao, m?: string, por?: "aluno" | "instrutor") {
    setBusy(true);
    try {
      await enviarAcao(aulaId, oc.id, acao, m, por);
      toast.success(
        acao === "confirmar" ? "Falta confirmada." :
        acao === "ia_errou" ? "Registrado: a IA errou. Vira teste para melhorar a detecção." :
        acao === "contestar" ? "Contestação enviada ao instrutor." :
        acao === "aceitar_contestacao" ? "Contestação aceita. Pontos removidos." : "Falta mantida.",
      );
      setForm(null);
      setMotivo("");
      onDone?.(acao);
      router.refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar.");
    } finally {
      setBusy(false);
    }
  }

  if (form) {
    const motivos = form === "ia_errou" ? MOTIVOS_IA : MOTIVOS_CONTESTAR;
    return (
      <div className="w-full rounded-2xl border border-line bg-surface-2 p-3">
        <p className="mb-2 text-[12.5px] font-semibold">{form === "ia_errou" ? "O que a IA errou?" : "Por que você contesta?"}</p>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {motivos.map((m) => (
            <button
              key={m}
              onClick={() => setMotivo(m)}
              className={cn("rounded-full border px-3 py-1 text-[12px]", motivo === m ? "border-accent bg-accent-2 text-accent" : "border-line bg-surface text-fg-2 hover:text-fg")}
            >
              {m}
            </button>
          ))}
        </div>
        <input
          value={motivo}
          onChange={(e) => setMotivo(e.target.value)}
          placeholder="Ou escreva em poucas palavras"
          maxLength={300}
          className="mb-2 w-full rounded-xl border border-line bg-surface px-3 py-2 text-[13px]"
        />
        <div className="flex gap-2">
          <button disabled={busy || !motivo.trim()} onClick={() => go(form, motivo.trim(), form === "contestar" ? "aluno" : "instrutor")} className={cn(btn, "bg-accent text-accent-ink hover:opacity-90")}>
            Enviar
          </button>
          <button disabled={busy} onClick={() => setForm(null)} className={cn(btn, "border border-line bg-surface text-fg-2")}>
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  if (oc.status === "pendente") {
    return (
      <div className="flex flex-wrap gap-2">
        <button disabled={busy} onClick={() => go("confirmar")} className={cn(btn, big, "bg-accent text-accent-ink hover:opacity-90")}>
          <Check className="size-4" /> {oc.categoria === "falta" ? "Confirmar falta" : "Registrar"}
        </button>
        <button disabled={busy} onClick={() => setForm("ia_errou")} className={cn(btn, big, "border border-line bg-surface text-fg hover:bg-surface-2")}>
          <X className="size-4" /> A IA errou
        </button>
      </div>
    );
  }
  if (oc.status === "confirmada") {
    return (
      <button disabled={busy} onClick={() => setForm("contestar")} className={cn(btn, big, "border border-line bg-surface text-fg hover:bg-surface-2")}>
        <Flag className="size-4" /> Contestar
      </button>
    );
  }
  if (oc.status === "contestada") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <button disabled={busy} onClick={() => go("aceitar_contestacao")} className={cn(btn, big, "bg-accent text-accent-ink hover:opacity-90")}>
          Aceitar contestação
        </button>
        <button disabled={busy} onClick={() => go("manter")} className={cn(btn, big, "border border-line bg-surface text-fg hover:bg-surface-2")}>
          Manter falta
        </button>
      </div>
    );
  }
  return oc.motivo ? <p className="text-fg-3 text-[12px]">Descartada: {oc.motivo}</p> : null;
}
