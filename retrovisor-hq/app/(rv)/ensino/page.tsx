import Link from "next/link";
import { ClipboardCheck, ListChecks, ShieldCheck, Siren } from "lucide-react";
import { listarAulas, resumir, fmtT } from "@/lib/aulas";
import { focoProximaAula } from "@/lib/relatorio";
import { REGUA } from "@/lib/regua";
import { PageHead, Panel, Pill, Empty } from "@/components/hq/primitives";
import { DataTable, KpiCard, KpiRow, MainRow, SegmentBar, Stack, TickGauge } from "@/components/hq/kit";
import { PorMinuto } from "@/components/rv/charts";
import { EnsinoTabs } from "@/components/rv/ensino-tabs";

export default async function VisaoGeral() {
  const aulas = await listarAulas();
  const aula = aulas[0];
  if (!aula) return <Empty title="Sem aulas ainda" body="Processe uma aula e ela aparece aqui." />;

  const r = resumir(aula);
  const minutos = Math.ceil(aula.duracao_s / 60);
  const data = Array.from({ length: minutos }, (_, i) => ({
    min: String(i + 1),
    faltas: aula.ocorrencias.filter((o) => o.categoria === "falta" && Math.floor(o.t[0] / 60) === i).length,
    atencao: aula.ocorrencias.filter((o) => o.categoria === "atencao" && Math.floor(o.t[0] / 60) === i).length,
  }));
  const revisadas = r.confirmadas + r.rejeitadas;
  const taxaErro = revisadas ? Math.round((r.rejeitadas / revisadas) * 100) : null;
  const foco = focoProximaAula(aula);

  return (
    <Stack>
      <EnsinoTabs atual="/ensino" />
      <PageHead compact title="Retrovisor: aula com IA" right={<Pill tone="green">Aula real · 1 aula</Pill>} />
      <KpiRow>
        <KpiCard label="Ocorrências detectadas" icon={Siren} tone="rose" value={r.total} legend={`em ${minutos} min de aula`} />
        <KpiCard label="Em revisão" icon={ListChecks} tone="amber" value={r.pendentes + r.contestadas} legend={r.contestadas ? `${r.contestadas} contestada(s)` : "aguardando o instrutor"} />
        <KpiCard label="Pontos confirmados" icon={ClipboardCheck} tone="blue" value={r.pontos} unit={`/ ${REGUA.limiteAprovacao}`} legend="soma pela régua da prova" />
        <KpiCard
          label="Previsão da prova"
          icon={ShieldCheck}
          tone={r.aprovado ? "green" : "rose"}
          value={r.aprovado ? "Dentro" : "Acima"}
          legend={r.pontosEmRisco ? `se as pendentes forem confirmadas: ${r.pontos + r.pontosEmRisco} pts` : "do limite de pontos"}
        />
      </KpiRow>

      <MainRow
        hero={
          <Panel title="Ocorrências por minuto da aula" action={<Pill tone="gray" dot={false}>{aula.id}</Pill>}>
            <PorMinuto data={data} />
            <SegmentBar
              className="mt-4"
              segments={[
                { label: "Em revisão", value: r.pendentes, tone: "amber" },
                { label: "Confirmadas", value: r.confirmadas, tone: "rose" },
                { label: "A IA errou", value: r.rejeitadas, tone: "gray" },
                { label: "Contestadas", value: r.contestadas, tone: "violet" },
              ]}
            />
          </Panel>
        }
        side={
          <>
            <Panel title="Pontos da prova simulada" action={<Pill tone="gray" dot={false}>limite {REGUA.limiteAprovacao}</Pill>}>
              <TickGauge
                value={Math.min(r.pontos + r.pontosEmRisco, REGUA.limiteAprovacao + 4)}
                max={REGUA.limiteAprovacao + 4}
                label={`${r.pontos}`}
                caption="pontos confirmados"
                tone={r.aprovado ? "green" : "rose"}
              />
              <p className="text-fg-3 mt-1 text-center text-[11.5px]">Régua: {REGUA.nome}</p>
            </Panel>
            <Panel title="Foco da próxima aula">
              {foco.length ? (
                <ol className="space-y-2 text-[13px]">
                  {foco.map((f, i) => (
                    <li key={f.texto} className="flex gap-2.5">
                      <span className="bg-accent-2 text-accent grid size-5 shrink-0 place-items-center rounded-full text-[11px] font-semibold">{i + 1}</span>
                      <span>
                        {f.texto} <span className="text-fg-3 tnum">({f.vezes}×)</span>
                      </span>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-fg-3 text-[13px]">Sem erros para treinar.</p>
              )}
            </Panel>
            <Panel title="Quanto a IA errou">
              <p className="text-[28px] font-semibold tracking-[-0.02em] tnum">{taxaErro === null ? "—" : `${taxaErro}%`}</p>
              <p className="text-fg-3 text-[12px]">
                {revisadas ? `${r.rejeitadas} de ${revisadas} revisadas.` : "Revise ocorrências para medir."} Cada correção vira teste.
              </p>
            </Panel>
          </>
        }
      />

      <Panel title="Aulas">
        <DataTable
          rowKey={(a) => a.id}
          rows={aulas}
          columns={[
            { key: "a", label: "Aula", render: (a) => <Link href={`/aulas/${a.id}`} className="font-medium hover:text-accent">{a.titulo}</Link> },
            { key: "al", label: "Aluno", render: (a) => a.aluno },
            { key: "d", label: "Duração", render: (a) => fmtT(a.duracao_s) },
            { key: "o", label: "Ocorrências", align: "right", render: (a) => resumir(a).total },
            { key: "p", label: "Pontos", align: "right", render: (a) => resumir(a).pontos },
          ]}
        />
      </Panel>
    </Stack>
  );
}
