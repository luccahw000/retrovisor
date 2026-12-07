// Régua de pontos da prova prática.
// Fonte: Resolução Contran 1.020/2025 (fim da falta eliminatória, soma de pontos), segundo
// reportagens (Portal 6, Promultas). CONFERIR no Manual Brasileiro de Exames de Direção
// Veicular (Senatran, fev/2026) antes de usar com aluno real. Cada estado entra em data diferente.
// A régua é dado, não código: trocar aqui não exige reprocessar vídeo.

export type Gravidade = "leve" | "media" | "grave" | "gravissima";

export const REGUA = {
  nome: "Res. Contran 1.020/2025 (a conferir no Manual)",
  verificadaNoManual: false,
  pontos: { leve: 1, media: 2, grave: 4, gravissima: 6 } as Record<Gravidade, number>,
  /** Aprovado com até este número de pontos; reprovado a partir de limite + 1. */
  limiteAprovacao: 10,
};

export const GRAVIDADE_LABEL: Record<Gravidade, string> = {
  leve: "Leve",
  media: "Média",
  grave: "Grave",
  gravissima: "Gravíssima",
};

export function pontosDe(g: Gravidade | null | undefined): number {
  return g ? REGUA.pontos[g] : 0;
}
