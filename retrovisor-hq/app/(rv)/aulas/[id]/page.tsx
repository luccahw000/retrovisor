import { EnsinoTabs } from "@/components/rv/ensino-tabs";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FileText } from "lucide-react";
import { lerAula, resumir } from "@/lib/aulas";
import { PageHead, Pill } from "@/components/hq/primitives";
import { Stack } from "@/components/hq/kit";
import { AulaView } from "@/components/rv/aula-view";

export default async function AulaPage({ params }: PageProps<"/aulas/[id]">) {
  const { id } = await params;
  const aula = await lerAula(id);
  if (!aula) notFound();
  const r = resumir(aula);
  return (
    <Stack>
      <EnsinoTabs atual="/aulas" />
      <PageHead
        compact
        eyebrow={<Link href="/aulas" className="text-fg-3 text-[12.5px] hover:text-fg">← Aulas</Link>}
        title={aula.titulo}
        right={
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone="gray" dot={false}>{aula.aluno}</Pill>
            <Pill tone="amber">{r.pendentes + r.contestadas} em revisão</Pill>
            <Pill tone={r.aprovado ? "green" : "rose"}>{r.pontos} pts confirmados</Pill>
            <Link href={`/relatorios/${aula.id}`} className="inline-flex h-9 items-center gap-1.5 rounded-full bg-accent px-4 text-[12.5px] font-semibold text-accent-ink">
              <FileText className="size-4" /> Relatório
            </Link>
          </div>
        }
      />
      <AulaView aula={aula} />
      {aula.observacoes.length > 0 && <p className="text-fg-3 px-1 text-[12px]">Limites desta aula: {aula.observacoes.join(" ")}</p>}
    </Stack>
  );
}
