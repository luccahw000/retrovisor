import { REGUA, GRAVIDADE_LABEL, pontosDe } from "./regua";
import type { Aula, Ocorrencia } from "./aulas";

const FOCO: Record<string, string> = {
  red_light: "Parar no semáforo vermelho, antes da linha de retenção",
  gaze_off_road: "Manter a cabeça e o olhar à frente da pista",
  eyes_closed: "Evitar baixar o rosto: olhar o painel só de relance",
  stop_sign: "Parar por completo na placa PARE",
  pedestrian_in_path: "Dar a vez ao pedestre na faixa",
};

/** Os 3 erros que mais aparecem na aula (sem contar o que a IA errou). */
export function focoProximaAula(a: Aula): { texto: string; vezes: number }[] {
  const n = new Map<string, number>();
  for (const o of a.ocorrencias) {
    if (o.status === "rejeitada") continue;
    for (const t of o.tipo) n.set(t, (n.get(t) ?? 0) + 1);
  }
  return [...n.entries()]
    .sort((x, y) => y[1] - x[1])
    .slice(0, 3)
    .map(([t, vezes]) => ({ texto: FOCO[t] ?? t, vezes }));
}

export function pontosConfirmados(a: Aula): number {
  return a.ocorrencias.filter((o) => o.status === "confirmada").reduce((s, o) => s + pontosDe(o.gravidade), 0);
}

export function fmtMin(s: number) {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

/** Texto curto para o aluno (WhatsApp). */
export function resumoAluno(a: Aula): string {
  const pts = pontosConfirmados(a);
  const foco = focoProximaAula(a);
  const faltas = a.ocorrencias.filter((o: Ocorrencia) => o.status === "confirmada" && o.categoria === "falta");
  const linhas = [
    `Resumo da aula (${Math.round(a.duracao_s / 60)} min)`,
    `Pontos de falta confirmados: ${pts} (limite para aprovação: ${REGUA.limiteAprovacao}).`,
    faltas.length
      ? "Faltas: " + faltas.map((f) => `${f.titulo} (${GRAVIDADE_LABEL[f.gravidade ?? "leve"].toLowerCase()}, min ${fmtMin(f.t[0])})`).join("; ") + "."
      : "Nenhuma falta confirmada.",
    foco.length ? "Para a próxima aula, treinar:\n" + foco.map((f, i) => `${i + 1}. ${f.texto}`).join("\n") : "",
  ];
  return linhas.filter(Boolean).join("\n");
}
