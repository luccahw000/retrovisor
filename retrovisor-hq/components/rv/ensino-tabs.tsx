import Link from "next/link";
import { cn } from "@/lib/utils";

const ABAS = [
  { href: "/ensino", label: "Resumo" },
  { href: "/aulas", label: "Aulas" },
  { href: "/revisao", label: "Revisão" },
  { href: "/relatorios", label: "Relatórios" },
];

/** Abas do módulo Retrovisor (aula com IA): ficam no topo das 4 telas. */
export function EnsinoTabs({ atual }: { atual: string }) {
  return (
    <div className="mb-1 flex gap-1.5 overflow-x-auto pb-1 pt-2">
      {ABAS.map((a) => (
        <Link key={a.href} href={a.href} className={cn("whitespace-nowrap rounded-full border px-4 py-2 text-[13px] font-medium", atual.startsWith(a.href) ? "border-transparent bg-fg text-surface" : "border-line bg-surface text-fg-2 hover:text-fg")}>
          {a.label}
        </Link>
      ))}
    </div>
  );
}
