import "server-only";
import { addDays, getSim, type Lancamento, type Lead, type RegistroFrota, type Sim } from "./sim";
import { gerarEventos, type EventoAgenda } from "./agenda-eventos";
import { lerDados, type Dados } from "./store";

const s0 = (v: unknown) => String(v ?? "");
const n0 = (v: unknown) => Number(v ?? 0);

/** Os dados simulados mais o que o usuário lançou pelos botões "Novo". Não altera o simulador original. */
export async function simComDados(): Promise<Sim> {
  const base = getSim();
  const d = await lerDados();
  return fundir(base, d);
}

export function fundir(base: Sim, d: Dados): Sim {
  const hoje = base.hoje;
  const mes = hoje.slice(0, 7);
  const ult = base.recebido.length - 1;
  const s: Sim = {
    ...base,
    alunos: [...base.alunos],
    veiculos: base.veiculos.map((v) => ({ ...v })),
    turmas: [...base.turmas],
    parcelas: [...base.parcelas],
    contas: [...base.contas],
    boletos: [...base.boletos],
    recebido: [...base.recebido],
    despesaTotal: [...base.despesaTotal],
    leadsNovos: [],
    registros: [],
    lancamentos: [],
    leadsExtra: 0,
  };
  const dias = (iso: string) => Math.round((new Date(hoje + "T12:00:00").getTime() - new Date(iso + "T12:00:00").getTime()) / 86400000);

  d.alunos.forEach((a) => {
    const cat = s0(a.cat) === "A" ? "A" : "B";
    s.alunos.unshift({
      id: a.id, uid: a.id, nome: s0(a.nome), cat, fase: "Teórico", matricula: s0(a.criadoEm).slice(0, 10) || hoje, ultimaAula: null, diasParado: 0,
      aulasFeitas: 0, aulasPlano: 20, instrutor: s0(a.instrutor) || (s.instrutores.find((i) => i.cat === cat)?.nome ?? "—"), pontos: null,
      plano: s0(a.plano), origem: s0(a.origem) || "WhatsApp direto", inadimplente: false,
    });
  });

  d.veiculos.forEach((v) => {
    const tipo = s0(v.tipo) === "moto" ? "moto" : "carro";
    s.veiculos.push({ id: v.id, uid: v.id, placa: s0(v.placa), modelo: s0(v.modelo), tipo, cat: s0(v.cat) === "A" ? "A" : "B", status: "ativo", kmMes: 0, custoKm: tipo === "moto" ? 1.2 : 2.8, revisaoEmDias: 90 });
  });

  d.registros.forEach((r) => {
    const reg: RegistroFrota = { id: r.id, placa: s0(r.placa), tipo: s0(r.tipo), valor: n0(r.valor), km: n0(r.km), data: s0(r.data) };
    s.registros.push(reg);
    const v = s.veiculos.find((x) => x.placa === reg.placa);
    if (v && reg.km) v.kmMes += reg.km;
    if (reg.data.slice(0, 7) === mes) s.despesaTotal[ult] += reg.valor;
  });

  d.turmas.forEach((t) => {
    s.turmas.push({ id: t.id, uid: t.id, nome: s0(t.nome), horario: s0(t.horario), vagas: Math.max(1, n0(t.vagas)), matriculados: 0, presenca: 0, proxima: s0(t.horario) });
  });

  d.leads.forEach((l) => {
    const lead: Lead = { id: l.id, nome: s0(l.nome), origem: s0(l.origem), contato: s0(l.contato), obs: s0(l.obs), criadoEm: s0(l.criadoEm) };
    s.leadsNovos.push(lead);
  });
  s.leadsExtra = s.leadsNovos.length;
  s.leadsNovos.reverse();

  d.lancamentos.forEach((x) => {
    const l: Lancamento = {
      id: x.id, tipo: s0(x.tipo) === "despesa" ? "despesa" : "receita", descricao: s0(x.descricao), parte: s0(x.parte), categoria: s0(x.categoria),
      valor: n0(x.valor), data: s0(x.data), forma: s0(x.forma) || "Pix", status: s0(x.status) === "pendente" ? "pendente" : "pago",
    };
    s.lancamentos.push(l);
    const doMes = l.data.slice(0, 7) === mes;
    if (l.status === "pago") {
      if (doMes) {
        if (l.tipo === "receita") s.recebido[ult] += l.valor;
        else s.despesaTotal[ult] += l.valor;
      }
    } else if (l.tipo === "receita") {
      const atraso = Math.max(0, dias(l.data));
      s.parcelas.unshift({ id: l.id, uid: l.id, aluno: l.parte || l.descricao, valor: l.valor, vence: l.data, forma: l.forma, status: atraso > 0 ? "vencida" : "aberta", atraso });
      if (l.forma === "Boleto") s.boletos.unshift({ id: l.id, aluno: l.parte || l.descricao, valor: l.valor, vence: l.data, status: atraso > 0 ? "vencido" : "aberto" });
    } else {
      const df = dias(l.data);
      s.contas.unshift({ id: l.id, uid: l.id, fornecedor: l.parte || l.descricao, categoria: l.categoria, valor: l.valor, vence: l.data, status: df > 0 ? "vencida" : df === 0 ? "vence hoje" : "a vencer" });
    }
  });
  s.lancamentos.reverse();
  return s;
}

/** Eventos do calendário: simulados + criados, editados ou removidos pelo usuário. */
export async function eventosDaAgenda(): Promise<EventoAgenda[]> {
  const base = getSim();
  const d = await lerDados();
  const removidos = new Set(d.removidos.map((r) => r.id));
  const mapa = new Map<string, EventoAgenda>();
  gerarEventos(fundir(base, d)).forEach((e) => mapa.set(e.id, e));
  d.eventos.forEach((e) => {
    mapa.set(e.id, {
      id: e.id, title: s0(e.title), description: s0(e.description), inicio: s0(e.inicio), fim: s0(e.fim), color: s0(e.color) || "blue",
      category: s0(e.category), tags: Array.isArray(e.tags) ? (e.tags as string[]) : [],
    });
  });
  return [...mapa.values()].filter((e) => !removidos.has(e.id));
}

export { addDays };
