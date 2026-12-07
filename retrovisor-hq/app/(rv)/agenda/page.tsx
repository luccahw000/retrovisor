import { CalendarCheck, CalendarDays, CalendarX, Clock } from "lucide-react";
import { eventosDaAgenda } from "@/lib/dados";
import { CalendarioAgenda } from "@/components/rv/calendario";
import { dataCurta, metricas } from "@/lib/sim";
import { simComDados } from "@/lib/dados";
import { Panel } from "@/components/hq/primitives";
import { KpiCard, KpiRow, MainRow, Stack } from "@/components/hq/kit";
import { AreaHead, AreaTabs, BarraH, Calor } from "@/components/rv/auto";
import { Barras } from "@/components/rv/graficos";
import { COR } from "@/lib/cores";
import { Tabela, type Col, type Linha } from "@/components/rv/tabela";

const ABAS = [{ k: "calendario", label: "Calendário" }, { k: "hoje", label: "Hoje" }, { k: "ocupacao", label: "Ocupação" }, { k: "instrutores", label: "Grade do instrutor" }, { k: "auditoria", label: "Auditoria" }];

export default async function Agenda({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const { aba = "calendario" } = await searchParams;
  const s = await simComDados();
  const m = metricas(s);
  const h = s.hojeAulas;
  const feitas = h.filter((x) => x.status === "feita").length;
  const faltou = h.filter((x) => x.status === "faltou").length;
  const prox = h.find((x) => x.status === "agendada" || x.status === "agora");

  const linhasHoje: Linha[] = h.map((x) => ({ hora: x.hora, aluno: x.aluno, instrutor: x.instrutor, veiculo: x.veiculo, status: x.status === "agendada" ? "Agendada" : x.status === "agora" ? "Em andamento" : x.status === "feita" ? "Concluída" : "Aluno faltou" }));
  const colsHoje: Col[] = [
    { key: "hora", label: "Hora" }, { key: "aluno", label: "Aluno" }, { key: "instrutor", label: "Instrutor" }, { key: "veiculo", label: "Veículo", kind: "placa" },
    { key: "status", label: "Situação", kind: "pill", tones: { Agendada: "gray", "Em andamento": "blue", Concluída: "green", "Aluno faltou": "rose" } },
  ];

  const instr: Linha[] = s.porInstrutor.map((p) => {
    const i = s.instrutores.find((x) => x.id === p.id)!;
    return { nome: p.nome, cat: p.cat, aulas: p.feitas, ocup: Math.round((p.feitas / p.capacidade) * 100), faltas: p.faltas, remarc: p.remarcadas, nota: i.nota.toLocaleString("pt-BR", { minimumFractionDigits: 1 }) };
  });
  const colsInstr: Col[] = [
    { key: "nome", label: "Instrutor" }, { key: "cat", label: "Cat.", kind: "cat" }, { key: "aulas", label: "Aulas (30 dias)", kind: "num", align: "right" },
    { key: "ocup", label: "Ocupação da grade", kind: "bar", tone: "accent" }, { key: "faltas", label: "Faltas do aluno", kind: "num", align: "right" }, { key: "remarc", label: "Remarcadas", kind: "num", align: "right" }, { key: "nota", label: "Nota dos alunos", align: "right" },
  ];

  // Auditoria: padrões que o dono precisa conferir (simulados)
  const al = s.alunos.filter((a) => a.fase === "Prático");
  const modelos: [string, string, "Alta" | "Média" | "Baixa"][] = [
    ["Aula com 28 min (mínimo de 50)", "Duração abaixo do mínimo", "Alta"], ["Relatório do instrutor não enviado", "Pendência de relatório", "Média"],
    ["Aula iniciada fora do horário agendado", "Atraso de 22 min", "Baixa"], ["Dois alunos no mesmo horário e veículo", "Conflito de agenda", "Alta"],
    ["Aula sem biometria do aluno", "Falta de confirmação", "Alta"], ["Percurso fora da área de aula", "GPS fora do trajeto", "Média"],
    ["Relatório do instrutor não enviado", "Pendência de relatório", "Média"], ["Aula com 41 min (mínimo de 50)", "Duração abaixo do mínimo", "Alta"],
  ];
  const audit: Linha[] = modelos.map(([titulo, tipo, grav], i) => ({ data: dataCurta(s.agendaDias[28 - i].dia), instrutor: s.instrutores[i % s.instrutores.length].nome, aluno: al[i % al.length].nome, titulo, tipo, grav }));
  const colsAudit: Col[] = [
    { key: "data", label: "Data" }, { key: "instrutor", label: "Instrutor" }, { key: "aluno", label: "Aluno" }, { key: "titulo", label: "Ocorrência" },
    { key: "grav", label: "Gravidade", kind: "pill", tones: { Alta: "rose", Média: "amber", Baixa: "gray" } },
  ];

  return (
    <Stack>
      <AreaHead icon={CalendarDays} title="Agenda" sub="Calendário, aulas do dia, ocupação e auditoria" />
      <AreaTabs base="/agenda" abas={ABAS} atual={aba} />

      {aba === "calendario" && <CalendarioAgenda eventos={await eventosDaAgenda()} />}

      {aba === "hoje" && (
        <>
          <KpiRow>
            <KpiCard label="Aulas hoje" icon={CalendarDays} tone="blue" value={h.length} legend="agendadas no dia" />
            <KpiCard label="Concluídas" icon={CalendarCheck} tone="green" value={feitas} legend="até agora" />
            <KpiCard label="Faltas do aluno" icon={CalendarX} tone="rose" value={faltou} legend="hoje" />
            <KpiCard label="Próxima aula" icon={Clock} tone="violet" value={prox?.hora ?? "—"} legend={prox ? `${prox.aluno} · ${prox.instrutor.split(" ")[0]}` : "sem mais aulas hoje"} />
          </KpiRow>
          <Panel title="Aulas do dia"><Tabela cols={colsHoje} rows={linhasHoje} busca={["aluno", "instrutor"]} filtro={{ key: "status", label: "Situação" }} passo={20} /></Panel>
        </>
      )}

      {aba === "ocupacao" && (
        <>
          <KpiRow>
            <KpiCard label="Ocupação da agenda" icon={CalendarDays} tone="blue" value={`${m.ocupAgenda}%`} legend="horários usados em 30 dias" />
            <KpiCard label="Aulas dadas" icon={CalendarCheck} tone="green" value={m.feitas30} legend="últimos 30 dias" />
            <KpiCard label="Faltas do aluno" icon={CalendarX} tone="rose" value={`${m.faltaPct}%`} legend={`${m.faltas30} aulas perdidas`} />
            <KpiCard label="Horários livres" icon={Clock} tone="amber" value={m.cap30 - m.marcadas30} legend="capacidade sem aluno" />
          </KpiRow>
          <MainRow
            hero={<Panel title="Aulas por dia"><Barras stacked data={s.agendaDias.map((d) => ({ x: d.dia.slice(8), Feitas: d.feitas, Faltas: d.faltas, Remarcadas: d.remarcadas }))} series={[{ key: "Feitas", label: "Feitas", color: COR.azul }, { key: "Remarcadas", label: "Remarcadas", color: COR.amarelo }, { key: "Faltas", label: "Faltas", color: COR.vermelho }]} /></Panel>}
            side={<Panel title="Mapa de calor da semana"><Calor dias={s.dias} faixas={s.faixas} v={s.calor} /><p className="text-fg-3 mt-3 text-[11.5px]">Quanto mais escuro, mais cheio. Horários vazios no meio do dia: espaço para vender aula avulsa.</p></Panel>}
          />
        </>
      )}

      {aba === "instrutores" && (
        <MainRow
          hero={<Panel title="Grade do instrutor · últimos 30 dias"><Tabela cols={colsInstr} rows={instr} /></Panel>}
          side={<Panel title="Aulas por instrutor"><BarraH itens={s.porInstrutor.map((p) => ({ nome: p.nome, valor: p.feitas }))} /></Panel>}
        />
      )}

      {aba === "auditoria" && (
        <>
          <KpiRow>
            <KpiCard label="Ocorrências" icon={CalendarX} tone="rose" value={audit.length} legend="para conferir" />
            <KpiCard label="Gravidade alta" icon={CalendarX} tone="amber" value={audit.filter((a) => a.grav === "Alta").length} legend="resolver primeiro" />
            <KpiCard label="Relatórios pendentes" icon={Clock} tone="blue" value={audit.filter((a) => String(a.titulo).startsWith("Relatório")).length} legend="instrutor deve enviar" />
            <KpiCard label="Aulas conferidas" icon={CalendarCheck} tone="green" value={`${Math.round((1 - audit.length / Math.max(1, m.feitas30)) * 100)}%`} legend="sem nenhuma ocorrência" />
          </KpiRow>
          <Panel title="Auditoria das aulas"><Tabela cols={colsAudit} rows={audit} busca={["instrutor", "aluno", "titulo"]} filtro={{ key: "grav", label: "Gravidade" }} /></Panel>
        </>
      )}
    </Stack>
  );
}
