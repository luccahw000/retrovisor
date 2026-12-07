import "server-only";
import { promises as fs } from "node:fs";
import path from "node:path";
import { pontosDe, REGUA, type Gravidade } from "./regua";

export type Status = "pendente" | "confirmada" | "rejeitada" | "contestada";

export type Contestacao = {
  por: "aluno" | "instrutor";
  motivo: string;
  em: string;
  resolucao?: "aceita" | "mantida";
  resolvidaEm?: string;
};

export type Ocorrencia = {
  id: string;
  tipo: string[];
  titulo: string;
  descricao: string;
  categoria: "falta" | "atencao";
  gravidade: Gravidade | null;
  camera: "rua" | "cabine";
  t: [number, number];
  confianca: number;
  origem: "IA";
  status: Status;
  motivo?: string;
  decididoEm?: string;
  contestacao?: Contestacao;
  clipe: { arquivo: string; inicio: number; fim: number; poster: string };
};

export type Aula = {
  id: string;
  titulo: string;
  aluno: string;
  instrutor: string;
  veiculo: string;
  duracao_s: number;
  rua_a_partir_de_s: number;
  rua_ate_s: number;
  video: string;
  gps: null | object;
  observacoes: string[];
  ocorrencias: Ocorrencia[];
};

type Estado = Record<string, Partial<Pick<Ocorrencia, "status" | "motivo" | "decididoEm" | "contestacao">>>;

const DATA = path.join(process.cwd(), "data");
// Na Vercel o disco do projeto é só leitura: o estado da demonstração vai para /tmp (zera a cada cold start).
const ESTADO = process.env.VERCEL ? "/tmp/rv" : DATA;
const agora = () => new Date().toISOString();

async function lerJson<T>(arq: string, padrao: T): Promise<T> {
  try {
    return JSON.parse(await fs.readFile(arq, "utf-8")) as T;
  } catch {
    return padrao;
  }
}

export async function listarAulas(): Promise<Aula[]> {
  let nomes: string[] = [];
  try {
    nomes = (await fs.readdir(path.join(DATA, "aulas"))).filter((n) => n.endsWith(".json"));
  } catch {}
  const aulas = await Promise.all(nomes.map((n) => lerJson<Aula | null>(path.join(DATA, "aulas", n), null)));
  const ok = aulas.filter((a): a is Aula => !!a);
  return Promise.all(ok.map((a) => comEstado(a)));
}

export async function lerAula(id: string): Promise<Aula | null> {
  if (!/^[\w-]+$/.test(id)) return null;
  const a = await lerJson<Aula | null>(path.join(DATA, "aulas", `${id}.json`), null);
  return a ? comEstado(a) : null;
}

async function comEstado(a: Aula): Promise<Aula> {
  const est = await lerJson<Estado>(path.join(ESTADO, "estado", `${a.id}.json`), {});
  return { ...a, ocorrencias: a.ocorrencias.map((o) => ({ ...o, ...est[o.id] })) };
}

export type Acao = "confirmar" | "ia_errou" | "contestar" | "aceitar_contestacao" | "manter";

/** Aplica a decisão do instrutor ou a contestação. Toda correção vira linha em correcoes.jsonl (fixture para a IA). */
export async function aplicar(
  aulaId: string,
  ocId: string,
  acao: Acao,
  motivo?: string,
  por?: "aluno" | "instrutor",
): Promise<Ocorrencia | { erro: string }> {
  const aula = await lerAula(aulaId);
  const oc = aula?.ocorrencias.find((o) => o.id === ocId);
  if (!aula || !oc) return { erro: "Ocorrência não encontrada." };

  const patch: Estado[string] = {};
  const em = agora();
  if (acao === "confirmar" && (oc.status === "pendente")) {
    patch.status = "confirmada";
    patch.decididoEm = em;
  } else if (acao === "ia_errou" && (oc.status === "pendente" || oc.status === "confirmada")) {
    patch.status = "rejeitada";
    patch.motivo = (motivo || "A IA errou").slice(0, 300);
    patch.decididoEm = em;
  } else if (acao === "contestar" && oc.status === "confirmada") {
    patch.status = "contestada";
    patch.contestacao = { por: por ?? "aluno", motivo: (motivo || "Sem motivo informado").slice(0, 300), em };
  } else if ((acao === "aceitar_contestacao" || acao === "manter") && oc.status === "contestada" && oc.contestacao) {
    const aceita = acao === "aceitar_contestacao";
    patch.status = aceita ? "rejeitada" : "confirmada";
    patch.motivo = aceita ? `Contestação aceita: ${oc.contestacao.motivo}` : oc.motivo;
    patch.contestacao = { ...oc.contestacao, resolucao: aceita ? "aceita" : "mantida", resolvidaEm: em };
    patch.decididoEm = em;
  } else {
    return { erro: `Ação "${acao}" não vale para o estado "${oc.status}".` };
  }

  const arq = path.join(ESTADO, "estado", `${aulaId}.json`);
  const est = await lerJson<Estado>(arq, {});
  est[ocId] = { ...est[ocId], ...patch };
  await fs.mkdir(path.dirname(arq), { recursive: true });
  await fs.writeFile(arq, JSON.stringify(est, null, 2), "utf-8");

  if (patch.status === "rejeitada" || patch.status === "confirmada") {
    const linha = JSON.stringify({
      aula: aulaId, ocorrencia: ocId, tipo: oc.tipo, t: oc.t, decisao: patch.status,
      motivo: patch.motivo ?? null, via: acao, em,
    });
    await fs.appendFile(path.join(ESTADO, "correcoes.jsonl"), linha + "\n", "utf-8");
  }
  return { ...oc, ...patch } as Ocorrencia;
}

/* ---------- Cálculos ---------- */

export type Resumo = {
  total: number;
  pendentes: number;
  confirmadas: number;
  rejeitadas: number;
  contestadas: number;
  /** Pontos já confirmados. */
  pontos: number;
  /** Pontos se todas as faltas pendentes forem confirmadas. */
  pontosEmRisco: number;
  aprovado: boolean;
  faltasPendentes: number;
};

export function resumir(a: Aula): Resumo {
  const c = (s: Status) => a.ocorrencias.filter((o) => o.status === s).length;
  const pontos = a.ocorrencias.filter((o) => o.status === "confirmada").reduce((s, o) => s + pontosDe(o.gravidade), 0);
  const pend = a.ocorrencias.filter((o) => o.status === "pendente" || o.status === "contestada");
  const pontosEmRisco = pend.reduce((s, o) => s + pontosDe(o.gravidade), 0);
  return {
    total: a.ocorrencias.length,
    pendentes: c("pendente"),
    confirmadas: c("confirmada"),
    rejeitadas: c("rejeitada"),
    contestadas: c("contestada"),
    pontos,
    pontosEmRisco,
    aprovado: pontos + pontosEmRisco <= REGUA.limiteAprovacao,
    faltasPendentes: pend.filter((o) => o.categoria === "falta").length,
  };
}

export function fmtT(s: number): string {
  const m = Math.floor(s / 60);
  const r = Math.floor(s % 60);
  return `${m}:${String(r).padStart(2, "0")}`;
}
