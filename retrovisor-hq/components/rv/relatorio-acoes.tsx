"use client";

import { Copy, Printer } from "lucide-react";
import { toast } from "sonner";

const btn = "inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-[12.5px] font-semibold text-fg hover:bg-surface-2";

export function RelatorioAcoes({ resumo }: { resumo: string }) {
  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <button
        className={btn}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(resumo);
            toast.success("Resumo copiado. Cole no WhatsApp do aluno.");
          } catch {
            toast.error("Não consegui copiar. Selecione o texto e copie.");
          }
        }}
      >
        <Copy className="size-4" /> Copiar resumo para o aluno
      </button>
      <button className={btn} onClick={() => window.print()}>
        <Printer className="size-4" /> Imprimir / salvar PDF
      </button>
    </div>
  );
}
