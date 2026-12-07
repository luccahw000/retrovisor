// Cadastros que o usuário lança pelo painel. Mesmo esquema nos formulários (navegador) e na validação (servidor).

export const COLECOES = ["lancamentos", "alunos", "veiculos", "registros", "turmas", "leads", "eventos", "removidos"] as const;
export type Colecao = (typeof COLECOES)[number];

export type Campo = {
  key: string;
  label: string;
  tipo: "texto" | "numero" | "data" | "select" | "area";
  opcoes?: string[];
  req?: boolean;
  placeholder?: string;
  padrao?: string | number;
};

export const CATEGORIAS_RECEITA = ["Matrícula", "Aula avulsa", "Reciclagem", "Taxa", "Outras receitas"];
export const CATEGORIAS_DESPESA = ["Folha e comissões", "Combustível", "Manutenção", "Aluguel", "Impostos", "Marketing", "Taxas (Detran, cartão)", "Outros"];
export const FORMAS = ["Pix", "Boleto", "Cartão", "Dinheiro", "Transferência"];
export const ORIGENS = ["Instagram", "Indicação", "Google", "WhatsApp direto", "Faixada/panfleto"];
export const PLANOS = ["Cat. B · 6x boleto", "Cat. B · à vista", "Cat. A · 6x boleto", "Cat. B · 10x cartão"];

export const hojeISO = () => new Date().toISOString().slice(0, 10);

export const SCHEMAS: Record<Exclude<Colecao, "eventos" | "removidos">, Campo[]> = {
  lancamentos: [
    { key: "tipo", label: "Tipo", tipo: "select", opcoes: ["receita", "despesa"], req: true, padrao: "receita" },
    { key: "descricao", label: "Descrição", tipo: "texto", req: true, placeholder: "Ex.: Parcela 3 da matrícula" },
    { key: "parte", label: "Aluno ou fornecedor", tipo: "texto", placeholder: "Quem pagou ou recebeu" },
    { key: "categoria", label: "Categoria", tipo: "select", opcoes: [...CATEGORIAS_RECEITA, ...CATEGORIAS_DESPESA], req: true },
    { key: "valor", label: "Valor (R$)", tipo: "numero", req: true, placeholder: "0,00" },
    { key: "data", label: "Data", tipo: "data", req: true },
    { key: "forma", label: "Forma", tipo: "select", opcoes: FORMAS, padrao: "Pix" },
    { key: "status", label: "Situação", tipo: "select", opcoes: ["pago", "pendente"], req: true, padrao: "pago" },
  ],
  alunos: [
    { key: "nome", label: "Nome do aluno", tipo: "texto", req: true },
    { key: "cat", label: "Categoria da CNH", tipo: "select", opcoes: ["B", "A"], req: true, padrao: "B" },
    { key: "plano", label: "Plano", tipo: "select", opcoes: PLANOS, req: true },
    { key: "origem", label: "Como conheceu", tipo: "select", opcoes: ORIGENS },
    { key: "instrutor", label: "Instrutor", tipo: "select", opcoes: [] },
  ],
  veiculos: [
    { key: "placa", label: "Placa", tipo: "texto", req: true, placeholder: "ABC1D23" },
    { key: "modelo", label: "Modelo", tipo: "texto", req: true, placeholder: "Ex.: Fiat Argo 1.0" },
    { key: "tipo", label: "Tipo", tipo: "select", opcoes: ["carro", "moto"], req: true, padrao: "carro" },
    { key: "cat", label: "Categoria", tipo: "select", opcoes: ["B", "A"], req: true, padrao: "B" },
  ],
  registros: [
    { key: "placa", label: "Veículo", tipo: "select", opcoes: [], req: true },
    { key: "tipo", label: "O que foi", tipo: "select", opcoes: ["Abastecimento", "Manutenção", "Seguro", "Outro"], req: true, padrao: "Abastecimento" },
    { key: "valor", label: "Valor (R$)", tipo: "numero", req: true },
    { key: "km", label: "Km rodados desde o último registro", tipo: "numero" },
    { key: "data", label: "Data", tipo: "data", req: true },
  ],
  turmas: [
    { key: "nome", label: "Nome da turma", tipo: "texto", req: true, placeholder: "Ex.: Legislação · sábado" },
    { key: "horario", label: "Dia e horário", tipo: "texto", req: true, placeholder: "Sáb 09:00" },
    { key: "vagas", label: "Vagas", tipo: "numero", req: true, padrao: 30 },
  ],
  leads: [
    { key: "nome", label: "Nome", tipo: "texto", req: true },
    { key: "origem", label: "Origem", tipo: "select", opcoes: ORIGENS, req: true },
    { key: "contato", label: "Contato", tipo: "texto", placeholder: "WhatsApp ou e-mail" },
    { key: "obs", label: "Observação", tipo: "area" },
  ],
};

export type Item = Record<string, string | number | string[]>;

const str = (v: unknown, max = 120) => String(v ?? "").trim().slice(0, max);

/** Valida e normaliza o que chega da tela. Devolve o item pronto ou a mensagem de erro. */
export function validar(colecao: Colecao, corpo: unknown): { item: Item } | { erro: string } {
  const b = (corpo ?? {}) as Record<string, unknown>;
  if (colecao === "removidos") {
    const id = str(b.id, 40);
    return /^[\w-]{3,40}$/.test(id) ? { item: { id } } : { erro: "Identificador inválido." };
  }
  if (colecao === "eventos") {
    const id = str(b.id, 40);
    const inicio = str(b.inicio, 19);
    const fim = str(b.fim, 19);
    if (!/^[\w-]{3,40}$/.test(id) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(inicio) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(fim)) return { erro: "Evento inválido." };
    const title = str(b.title, 120);
    if (!title) return { erro: "Informe o título." };
    return {
      item: {
        id, title, description: str(b.description, 400), inicio: inicio.slice(0, 16), fim: fim.slice(0, 16),
        color: str(b.color, 12) || "blue", category: str(b.category, 40), tags: Array.isArray(b.tags) ? (b.tags as unknown[]).map((t) => str(t, 30)).slice(0, 8) : [],
      },
    };
  }
  const campos = SCHEMAS[colecao];
  const item: Item = {};
  for (const c of campos) {
    const v = b[c.key];
    if (c.tipo === "numero") {
      const n = Number(String(v ?? "").replace(",", "."));
      if (v === "" || v === undefined || v === null) {
        if (c.req) return { erro: `Informe ${c.label.toLowerCase()}.` };
        continue;
      }
      if (!Number.isFinite(n) || n < 0 || n > 10_000_000) return { erro: `${c.label} inválido.` };
      if (c.req && n === 0) return { erro: `${c.label} deve ser maior que zero.` };
      item[c.key] = Math.round(n * 100) / 100;
    } else if (c.tipo === "data") {
      const d = str(v, 10);
      if (!d) {
        if (c.req) return { erro: `Informe ${c.label.toLowerCase()}.` };
        continue;
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return { erro: `${c.label} inválida.` };
      item[c.key] = d;
    } else {
      let t = str(v, c.tipo === "area" ? 400 : 80);
      if (colecao === "veiculos" && c.key === "placa") t = t.toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (!t) {
        if (c.req) return { erro: `Informe ${c.label.toLowerCase()}.` };
        continue;
      }
      if (c.tipo === "select" && c.opcoes && c.opcoes.length && !c.opcoes.includes(t)) return { erro: `${c.label} inválido.` };
      if (colecao === "veiculos" && c.key === "placa" && t.length !== 7) return { erro: "A placa deve ter 7 caracteres." };
      item[c.key] = t;
    }
  }
  return { item };
}
