import { Clock, GraduationCap, UserCheck, UserMinus, UserPlus, Users } from "lucide-react";
import { NovoRegistro } from "@/components/rv/novo";
import { dataCurta, metricas } from "@/lib/sim";
import { simComDados } from "@/lib/dados";
import { Panel } from "@/components/hq/primitives";
import { KpiCard, KpiRow, MainRow, Stack } from "@/components/hq/kit";
import { AreaHead, AreaTabs } from "@/components/rv/auto";
import { Barras, Rosca } from "@/components/rv/graficos";
import { COR } from "@/lib/cores";
import { Tabela, type Col, type Linha } from "@/components/rv/tabela";

const ABAS = [{ k: "resumo", label: "Resumo" }, { k: "lista", label: "Todos os alunos" }, { k: "risco", label: "Em risco" }];
const FASE_TOM = { Teórico: "cyan", Prático: "blue", "Aguardando prova": "violet", Aprovado: "green", Parado: "amber", Evadido: "gray" } as const;

export default async function Alunos({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const { aba = "resumo" } = await searchParams;
  const s = await simComDados();
  const m = metricas(s);
  const mediaAulas = Math.round(s.alunos.filter((a) => a.fase === "Prático").reduce((t, a) => t + a.aulasFeitas, 0) / Math.max(1, s.alunos.filter((a) => a.fase === "Prático").length));

  const fases = (["Teórico", "Prático", "Aguardando prova", "Aprovado", "Parado", "Evadido"] as const).map((f) => ({ name: f, value: s.alunos.filter((a) => a.fase === f).length }));
  const cores = [COR.ciano, COR.azul, COR.roxo, COR.verde, COR.amarelo, COR.cinza];

  const linhas: Linha[] = s.alunos.map((a) => ({
    uid: a.uid ?? null, nome: a.nome, cat: a.cat, fase: a.fase, instrutor: a.instrutor, aulas: Math.min(100, Math.round((a.aulasFeitas / a.aulasPlano) * 100)),
    pontos: a.pontos, ultima: a.ultimaAula ? dataCurta(a.ultimaAula) : null, situacao: a.inadimplente ? "Inadimplente" : "Em dia", origem: a.origem,
  }));
  const colsLista: Col[] = [
    { key: "nome", label: "Aluno" }, { key: "cat", label: "Cat.", kind: "cat" }, { key: "fase", label: "Fase", kind: "pill", tones: FASE_TOM },
    { key: "instrutor", label: "Instrutor" }, { key: "aulas", label: "Aulas (de 20)", kind: "bar" }, { key: "pontos", label: "Pontos/aula", kind: "num", align: "right" },
    { key: "ultima", label: "Última aula" }, { key: "situacao", label: "Financeiro", kind: "pill", tones: { "Em dia": "green", Inadimplente: "rose" } },
  ];

  const risco: Linha[] = s.alunos
    .filter((a) => a.fase === "Parado" || (a.pontos !== null && a.pontos >= 10 && a.fase === "Prático") || (a.inadimplente && a.fase !== "Evadido" && a.fase !== "Aprovado"))
    .map((a) => {
      const motivo = a.fase === "Parado" ? `Parado há ${a.diasParado} dias` : a.pontos !== null && a.pontos >= 10 && a.fase === "Prático" ? `Pontos altos (${a.pontos}/aula)` : "Parcela em atraso";
      return { nome: a.nome, cat: a.cat, fase: a.fase, motivo, instrutor: a.instrutor, msg: `Olá, ${a.nome.split(" ")[0]}! Aqui é da Autoescola Modelo. Sentimos sua falta nas aulas. Vamos marcar o próximo horário? Responda por aqui que a gente encaixa.` };
    });
  const colsRisco: Col[] = [
    { key: "nome", label: "Aluno" }, { key: "cat", label: "Cat.", kind: "cat" }, { key: "fase", label: "Fase", kind: "pill", tones: FASE_TOM },
    { key: "motivo", label: "Por que está em risco" }, { key: "instrutor", label: "Instrutor" },
  ];

  return (
    <Stack>
      <AreaHead icon={Users} title="Alunos" sub="Matrícula, fase, aulas e risco de evasão" right={<NovoRegistro colecao="alunos" titulo="Novo aluno" botao="Novo aluno" descricao="Matrícula de um aluno novo. Ele entra na fase Teórico." opcoes={{ instrutor: s.instrutores.map((i) => i.nome) }} />} />
      <AreaTabs base="/alunos" abas={ABAS} atual={aba} />

      {aba === "resumo" && (
        <>
          <KpiRow>
            <KpiCard label="Alunos ativos" icon={Users} tone="blue" value={m.ativos} legend="em curso (sem aprovados e evadidos)" />
            <KpiCard label="Matrículas no mês" icon={UserPlus} tone="green" value={m.matriculasMes} legend="novos alunos" />
            <KpiCard label="Parados há +30 dias" icon={UserMinus} tone="amber" value={m.parados} legend="risco de evasão" />
            <KpiCard label="Aprovação na 1ª prova" icon={UserCheck} tone="violet" value={`${m.aprovacao}%`} legend="último mês fechado" />
          </KpiRow>
          <MainRow
            hero={
              <Panel title="Provas e aprovações por mês">
                <Barras data={s.meses.map((x, i) => ({ x, Provas: s.provas[i].tent, Aprovados: s.provas[i].ok }))} series={[{ key: "Provas", label: "Fizeram a prova", color: COR.cinza }, { key: "Aprovados", label: "Aprovados", color: COR.verde }]} />
              </Panel>
            }
            side={
              <>
                <Panel title="Alunos por fase">
                  <Rosca data={fases.map((f, i) => ({ ...f, color: cores[i] }))} sub="alunos" />
                </Panel>
                <Panel title="Ritmo">
                  <div className="grid grid-cols-2 gap-3">
                    <div><p className="text-fg-3 text-[12px]">Aulas por aluno (prático)</p><p className="flex items-center gap-1.5 text-[22px] font-semibold tnum"><GraduationCap className="text-tag-blue size-5" />{mediaAulas}</p></div>
                    <div><p className="text-fg-3 text-[12px]">Evasão acumulada</p><p className="flex items-center gap-1.5 text-[22px] font-semibold tnum"><Clock className="text-tag-amber size-5" />{m.evadidos}</p></div>
                  </div>
                </Panel>
              </>
            }
          />
        </>
      )}

      {aba === "lista" && (
        <Panel title={`${s.alunos.length} alunos`}>
          <Tabela cols={colsLista} rows={linhas} busca={["nome", "instrutor"]} filtro={{ key: "fase", label: "Fase" }} remover="alunos" passo={14} />
        </Panel>
      )}

      {aba === "risco" && (
        <Panel title={`${risco.length} alunos pedem contato`} action={<span className="text-fg-3 text-[12px]">copie a mensagem e cole no WhatsApp</span>}>
          <Tabela cols={colsRisco} rows={risco} busca={["nome", "motivo"]} copiar="Copiar mensagem de retorno" passo={14} />
        </Panel>
      )}
    </Stack>
  );
}
