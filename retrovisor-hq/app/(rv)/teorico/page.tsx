import { BookOpen, GraduationCap, Percent, Users } from "lucide-react";
import { NovoRegistro } from "@/components/rv/novo";
import { simComDados } from "@/lib/dados";
import { Panel } from "@/components/hq/primitives";
import { KpiCard, KpiRow, MainRow, Stack } from "@/components/hq/kit";
import { AreaHead } from "@/components/rv/auto";
import { Barras } from "@/components/rv/graficos";
import { COR } from "@/lib/cores";
import { Tabela, type Col, type Linha } from "@/components/rv/tabela";

export default async function Teorico() {
  const s = await simComDados();
  const vagas = s.turmas.reduce((t, x) => t + x.vagas, 0);
  const mat = s.turmas.reduce((t, x) => t + x.matriculados, 0);
  const presenca = Math.round(s.turmas.reduce((t, x) => t + x.presenca, 0) / s.turmas.length);
  const fila = s.alunos.filter((a) => a.fase === "Teórico").length;

  const linhas: Linha[] = s.turmas.map((t) => ({
    uid: t.uid ?? null, nome: t.nome, horario: t.horario, ocup: Math.round((t.matriculados / t.vagas) * 100), mat: `${t.matriculados}/${t.vagas}`, presenca: t.presenca,
    sit: t.matriculados / t.vagas < 0.6 ? "Vagas sobrando" : t.matriculados >= t.vagas - 1 ? "Quase lotada" : "Em andamento",
  }));
  const cols: Col[] = [
    { key: "nome", label: "Turma" }, { key: "horario", label: "Horário" }, { key: "mat", label: "Alunos" },
    { key: "ocup", label: "Ocupação", kind: "bar", tone: "accent" }, { key: "presenca", label: "Presença", kind: "bar", tone: "ok" },
    { key: "sit", label: "Situação", kind: "pill", tones: { "Vagas sobrando": "amber", "Quase lotada": "rose", "Em andamento": "green" } },
  ];

  return (
    <Stack>
      <AreaHead icon={GraduationCap} title="Teórico" sub="Turmas, vagas e presença" right={<NovoRegistro colecao="turmas" titulo="Nova turma" botao="Nova turma" descricao="Turma de aula teórica" />} />
      <KpiRow>
        <KpiCard label="Turmas ativas" icon={BookOpen} tone="blue" value={s.turmas.length} legend="em andamento" />
        <KpiCard label="Vagas preenchidas" icon={Users} tone="green" value={`${Math.round((mat / vagas) * 100)}%`} legend={`${mat} de ${vagas} vagas`} />
        <KpiCard label="Presença média" icon={Percent} tone="violet" value={`${presenca}%`} legend="nas aulas teóricas" />
        <KpiCard label="Alunos no teórico" icon={GraduationCap} tone="amber" value={fila} legend="ainda sem iniciar o prático" />
      </KpiRow>
      <MainRow
        hero={<Panel title="Turmas"><Tabela cols={cols} rows={linhas} busca={["nome"]} remover="turmas" /></Panel>}
        side={<Panel title="Presença por turma"><Barras data={s.turmas.map((t) => ({ x: t.nome.split(" ")[0].slice(0, 8), Presença: t.presenca }))} series={[{ key: "Presença", label: "Presença %", color: COR.verde }]} height={200} /><p className="text-fg-3 mt-2 text-[11.5px]">Turma noturna perde alunos: avise por WhatsApp na véspera.</p></Panel>}
      />
    </Stack>
  );
}
