import { EnsinoTabs } from "@/components/rv/ensino-tabs";
import Link from "next/link";
import { notFound } from "next/navigation";
import { fmtT, lerAula, resumir } from "@/lib/aulas";
import { focoProximaAula, resumoAluno } from "@/lib/relatorio";
import { GRAVIDADE_LABEL, REGUA } from "@/lib/regua";
import { PageHead, Panel, Pill, Stat } from "@/components/hq/primitives";
import { DataTable, Stack } from "@/components/hq/kit";
import { RelatorioAcoes } from "@/components/rv/relatorio-acoes";
import { StatusPill, TipoPill } from "@/components/rv/bits";

export default async function RelatorioPage({ params }: PageProps<"/relatorios/[id]">) {
  const { id } = await params;
  const aula = await lerAula(id);
  if (!aula) notFound();
  const r = resumir(aula);
  const foco = focoProximaAula(aula);
  const resumo = resumoAluno(aula);
  const validas = aula.ocorrencias.filter((o) => o.status !== "rejeitada");
  const pendentes = r.pendentes + r.contestadas;

  return (
    <Stack>
      <EnsinoTabs atual="/relatorios" />
      <PageHead
        compact
        eyebrow={<Link href="/relatorios" className="text-fg-3 text-[12.5px] hover:text-fg print:hidden">← Relatórios</Link>}
        title={`Relatório: ${aula.titulo}`}
        right={<RelatorioAcoes resumo={resumo} />}
      />

      {pendentes > 0 && (
        <p className="rounded-2xl bg-warn-bg px-4 py-3 text-[13px] text-warn print:hidden">
          Rascunho: {pendentes} ocorrência(s) ainda em revisão. O instrutor deve decidir antes de enviar ao aluno.
        </p>
      )}

      <Panel>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
          <Stat label="Aluno" value={aula.aluno} />
          <Stat label="Instrutor" value={aula.instrutor} />
          <Stat label="Duração" value={`${fmtT(aula.duracao_s)} min`} sub={aula.gps ? "com trajeto GPS" : "sem GPS nesta aula"} />
          <Stat label="Pontos confirmados" value={`${r.pontos} / ${REGUA.limiteAprovacao}`} sub={r.aprovado ? "dentro do limite" : "acima do limite"} />
        </div>
      </Panel>

      <div className="grid gap-3 md:gap-4 xl:grid-cols-12 xl:items-start">
        <div className="min-w-0 xl:col-span-8">
          <Panel title="Ocorrências da aula">
            <DataTable
              rowKey={(o) => o.id}
              rows={validas}
              empty="Nenhuma ocorrência válida."
              columns={[
                { key: "t", label: "Minuto", render: (o) => fmtT(o.t[0]) },
                {
                  key: "o",
                  label: "Ocorrência",
                  render: (o) => (
                    <span className="flex items-center gap-3">
                      <img src={o.clipe.poster} alt="" className="hidden h-10 w-[72px] rounded-md bg-black object-cover sm:block" />
                      <span>{o.titulo}</span>
                    </span>
                  ),
                },
                { key: "g", label: "Tipo", render: (o) => <TipoPill o={o} /> },
                { key: "p", label: "Pontos", align: "right", render: (o) => (o.gravidade ? REGUA.pontos[o.gravidade] : "—") },
                { key: "s", label: "Situação", render: (o) => <StatusPill status={o.status} categoria={o.categoria} /> },
              ]}
            />
            <p className="text-fg-3 mt-3 text-[11.5px]">
              Régua: {REGUA.nome}. Gravidade: {Object.entries(GRAVIDADE_LABEL).map(([k, v]) => `${v} ${REGUA.pontos[k as keyof typeof REGUA.pontos]}`).join(", ")}. Atenção não soma pontos.
            </p>
          </Panel>
        </div>
        <div className="flex min-w-0 flex-col gap-3 md:gap-4 xl:col-span-4">
          <Panel title="Para a próxima aula">
            {foco.length ? (
              <ol className="space-y-2 text-[13px]">
                {foco.map((f, i) => (
                  <li key={f.texto} className="flex gap-2.5">
                    <span className="bg-accent-2 text-accent grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold">{i + 1}</span>
                    <span>{f.texto}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-fg-3 text-[13px]">Nada para treinar.</p>
            )}
          </Panel>
          <Panel title="Resumo para o aluno" action={<Pill tone="gray" dot={false}>WhatsApp</Pill>}>
            <pre className="text-fg-2 whitespace-pre-wrap font-sans text-[12.5px] leading-relaxed">{resumo}</pre>
          </Panel>
          <Panel title="Limites desta aula">
            <ul className="text-fg-2 list-disc space-y-1 pl-4 text-[12.5px]">
              {aula.observacoes.map((o) => (
                <li key={o}>{o}</li>
              ))}
              <li>A IA sugere; o instrutor decide.</li>
            </ul>
          </Panel>
        </div>
      </div>
    </Stack>
  );
}
