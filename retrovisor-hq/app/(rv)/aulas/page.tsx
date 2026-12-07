import { EnsinoTabs } from "@/components/rv/ensino-tabs";
import Link from "next/link";
import { listarAulas, resumir, fmtT } from "@/lib/aulas";
import { PageHead, Panel, Pill } from "@/components/hq/primitives";
import { DataTable, Stack } from "@/components/hq/kit";

export default async function Aulas() {
  const aulas = await listarAulas();
  return (
    <Stack>
      <EnsinoTabs atual="/aulas" />
      <PageHead compact title="Aulas" />
      <Panel>
        <DataTable
          rowKey={(a) => a.id}
          rows={aulas}
          empty="Nenhuma aula processada."
          columns={[
            { key: "a", label: "Aula", render: (a) => <Link href={`/aulas/${a.id}`} className="font-medium hover:text-accent">{a.titulo}</Link> },
            { key: "al", label: "Aluno", render: (a) => a.aluno },
            { key: "i", label: "Instrutor", render: (a) => a.instrutor },
            { key: "d", label: "Duração", render: (a) => fmtT(a.duracao_s) },
            { key: "o", label: "Ocorrências", align: "right", render: (a) => resumir(a).total },
            {
              key: "r",
              label: "Em revisão",
              align: "right",
              render: (a) => {
                const n = resumir(a).pendentes;
                return n ? <Pill tone="amber">{n}</Pill> : <Pill tone="green">0</Pill>;
              },
            },
            { key: "p", label: "Pontos", align: "right", render: (a) => resumir(a).pontos },
          ]}
        />
      </Panel>
    </Stack>
  );
}
