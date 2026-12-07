import { EnsinoTabs } from "@/components/rv/ensino-tabs";
import { listarAulas } from "@/lib/aulas";
import { PageHead } from "@/components/hq/primitives";
import { Stack } from "@/components/hq/kit";
import { Revisao } from "@/components/rv/revisao";

export default async function RevisaoPage() {
  const aulas = await listarAulas();
  const itens = aulas
    .flatMap((a) =>
      a.ocorrencias
        .filter((o) => o.status === "pendente" || o.status === "contestada")
        .map((oc) => ({
          aulaId: a.id,
          aluno: a.aluno,
          oc,
          // todos os erros da aula: um clipe de 30 s pode pegar mais de um
          erros: a.ocorrencias.filter((e) => e.status !== "rejeitada").map((e) => ({ id: e.id, titulo: e.titulo, t: e.t })),
        })),
    )
    // faltas primeiro, depois a menor confiança, depois a ordem na aula
    .sort(
      (x, y) =>
        Number(y.oc.categoria === "falta") - Number(x.oc.categoria === "falta") ||
        x.oc.confianca - y.oc.confianca ||
        x.oc.t[0] - y.oc.t[0],
    );
  return (
    <Stack>
      <EnsinoTabs atual="/revisao" />
      <PageHead compact title="Revisão" />
      <Revisao itens={itens} />
    </Stack>
  );
}
