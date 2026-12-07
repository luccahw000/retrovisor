"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SCHEMAS, type Campo } from "@/lib/schemas";

type Col = keyof typeof SCHEMAS;

const campoCls = "h-10 w-full rounded-xl border border-line bg-surface-2 px-3 text-[14px] outline-none focus:border-accent";

function hojeLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Botão "Novo ..." com formulário. Os campos vêm de lib/schemas.ts; `opcoes` troca a lista de um campo,
 * `fixos` define valores que o usuário não escolhe (ex.: tipo = receita) e `ocultar` esconde campos.
 */
export function NovoRegistro({ colecao, titulo, botao, descricao, opcoes = {}, fixos = {}, ocultar = [], contorno }: {
  colecao: Col;
  titulo: string;
  botao: string;
  descricao?: string;
  opcoes?: Record<string, string[]>;
  fixos?: Record<string, string>;
  ocultar?: string[];
  contorno?: boolean;
}) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [busy, setBusy] = useState(false);
  const [erro, setErro] = useState("");
  const campos: Campo[] = SCHEMAS[colecao]
    .filter((c) => !ocultar.includes(c.key) && !(c.key in fixos))
    .map((c) => ({ ...c, opcoes: opcoes[c.key] ?? c.opcoes }));

  const inicial = () =>
    Object.fromEntries(campos.map((c) => [c.key, c.tipo === "data" ? hojeLocal() : String(c.padrao ?? (c.tipo === "select" ? c.opcoes?.[0] ?? "" : ""))]));
  const [v, setV] = useState<Record<string, string>>(inicial);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErro("");
    try {
      const r = await fetch(`/api/dados/${colecao}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...v, ...fixos }) });
      const j = (await r.json().catch(() => ({}))) as { erro?: string };
      if (!r.ok) throw new Error(j.erro ?? "Não consegui salvar.");
      toast.success("Salvo.");
      setAberto(false);
      setV(inicial());
      router.refresh();
    } catch (x) {
      setErro(x instanceof Error ? x.message : "Erro ao salvar.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button
        onClick={() => { setV(inicial()); setErro(""); setAberto(true); }}
        className={cn("inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-semibold transition-opacity hover:opacity-90", contorno ? "border border-line bg-surface text-fg" : "bg-accent text-accent-ink")}
      >
        <Plus className="size-4" />
        {botao}
      </button>
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogContent className="max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{titulo}</DialogTitle>
            {descricao && <DialogDescription>{descricao}</DialogDescription>}
          </DialogHeader>
          <form onSubmit={enviar} className="grid gap-3.5">
            <div className="grid gap-3.5 sm:grid-cols-2">
              {campos.map((c) => (
                <label key={c.key} className={cn("grid gap-1.5", (c.tipo === "area" || c.key === "descricao" || c.key === "nome" || c.key === "modelo") && "sm:col-span-2")}>
                  <span className="text-fg-2 text-[12px] font-medium">{c.label}{c.req && <span className="text-crit"> *</span>}</span>
                  {c.tipo === "select" ? (
                    <select value={v[c.key] ?? ""} onChange={(e) => setV({ ...v, [c.key]: e.target.value })} className={campoCls} required={c.req}>
                      {!c.req && <option value="">—</option>}
                      {(c.opcoes ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
                    </select>
                  ) : c.tipo === "area" ? (
                    <textarea value={v[c.key] ?? ""} onChange={(e) => setV({ ...v, [c.key]: e.target.value })} rows={3} className={cn(campoCls, "h-auto py-2")} placeholder={c.placeholder} />
                  ) : (
                    <input
                      type={c.tipo === "numero" ? "number" : c.tipo === "data" ? "date" : "text"}
                      step={c.tipo === "numero" ? "0.01" : undefined}
                      min={c.tipo === "numero" ? 0 : undefined}
                      inputMode={c.tipo === "numero" ? "decimal" : undefined}
                      value={v[c.key] ?? ""}
                      onChange={(e) => setV({ ...v, [c.key]: e.target.value })}
                      className={campoCls}
                      placeholder={c.placeholder}
                      required={c.req}
                      maxLength={c.tipo === "texto" ? 80 : undefined}
                    />
                  )}
                </label>
              ))}
            </div>
            {erro && <p className="text-crit text-[12.5px]">{erro}</p>}
            <DialogFooter>
              <button type="button" onClick={() => setAberto(false)} className="h-10 rounded-full border border-line px-5 text-[13px] font-semibold">Cancelar</button>
              <button disabled={busy} className="bg-accent text-accent-ink h-10 rounded-full px-5 text-[13px] font-semibold disabled:opacity-60">{busy ? "Salvando…" : "Salvar"}</button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
