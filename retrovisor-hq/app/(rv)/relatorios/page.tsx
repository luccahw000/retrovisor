import { EnsinoTabs } from "@/components/rv/ensino-tabs";
import Link from "next/link";
import { listarAulas, resumir } from "@/lib/aulas";
import { PageHead, Panel } from "@/components/hq/primitives";
import { DataTable, Stack } from "@/components/hq/kit";

export default async function Relatorios() {
  const aulas = await listarAulas();
  return (
    <Stack>
      <EnsinoTabs atual="/relatorios" />
      <PageHead compact title="Relatórios" />
      <Panel>
        <DataTable
          rowKey={(a) => a.id}
          rows={aulas}
          columns={[
            { key: "a", label: "Aula", render: (a) => <Link href={`/relatorios/${a.id}`} className="font-medium hover:text-accent">{a.titulo}</Link> },
            { key: "al", label: "Aluno", render: (a) => a.aluno },
            { key: "p", label: "Pontos", align: "right", render: (a) => resumir(a).pontos },
            { key: "o", label: "", align: "right", render: (a) => <Link href={`/relatorios/${a.id}`} className="text-accent text-[12.5px] font-semibold">Abrir →</Link> },
          ]}
        />
      </Panel>
    </Stack>
  );
}
