// DADOS SIMULADOS de uma autoescola fictícia, para demonstração do painel de gestão.
// Nada aqui é real: nomes, placas, valores e telefones são inventados. Determinístico (mesma semente = mesmos números).
// Os módulos espelham o que o e-Condutor já tinha: alunos, agenda/auditoria, grade do instrutor, teórico,
// financeiro (receber, pagar, boletos, pagamentos digitais, fornecedores), veículos, links de cadastro.

export const DEMO = "Dados de demonstração";

function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIA = 86400000;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DIA);

export type Cat = "A" | "B";
export type Fase = "Teórico" | "Prático" | "Aguardando prova" | "Aprovado" | "Parado" | "Evadido";
export type Instrutor = { id: string; nome: string; cat: Cat; veiculoId: string; desde: string; nota: number };
export type Veiculo = { id: string; placa: string; modelo: string; tipo: "carro" | "moto"; cat: Cat; status: "ativo" | "manutenção"; kmMes: number; custoKm: number; revisaoEmDias: number; uid?: string };
export type Aluno = {
  id: string; nome: string; cat: Cat; fase: Fase; matricula: string; ultimaAula: string | null;
  diasParado: number; aulasFeitas: number; aulasPlano: number; instrutor: string; pontos: number | null;
  plano: string; origem: string; inadimplente: boolean; uid?: string;
};
export type Parcela = { id: string; aluno: string; valor: number; vence: string; forma: string; status: "aberta" | "vencida"; atraso: number; uid?: string };
export type Conta = { id: string; fornecedor: string; categoria: string; valor: number; vence: string; status: "a vencer" | "vence hoje" | "vencida"; uid?: string };
export type Boleto = { id: string; aluno: string; valor: number; vence: string; status: "pago" | "aberto" | "vencido" };
export type Turma = { id: string; nome: string; horario: string; vagas: number; matriculados: number; presenca: number; proxima: string; uid?: string };
export type Lancamento = { id: string; tipo: "receita" | "despesa"; descricao: string; parte: string; categoria: string; valor: number; data: string; forma: string; status: "pago" | "pendente" };
export type RegistroFrota = { id: string; placa: string; tipo: string; valor: number; km: number; data: string };
export type Lead = { id: string; nome: string; origem: string; contato: string; obs: string; criadoEm: string };
export type AulaHoje = { hora: string; aluno: string; instrutor: string; veiculo: string; status: "feita" | "agora" | "agendada" | "faltou" };

const NOMES = ["Ana", "Bruno", "Carla", "Diego", "Eduarda", "Felipe", "Gabriela", "Henrique", "Isabela", "João", "Karina", "Lucas", "Mariana", "Nicolas", "Olívia", "Pedro", "Rafaela", "Samuel", "Tatiane", "Vinícius", "Yasmin", "Rodrigo", "Letícia", "Thiago", "Camila", "Leandro", "Bianca", "Gustavo", "Larissa", "Matheus"];
const SOBRE = ["Almeida", "Barros", "Cardoso", "Duarte", "Esteves", "Farias", "Gomes", "Henriques", "Ibrahim", "Junqueira", "Lacerda", "Macedo", "Nogueira", "Oliveira", "Pacheco", "Queiroz", "Ribeiro", "Siqueira", "Teixeira", "Valente", "Xavier", "Moraes", "Castro", "Dantas", "Freitas"];

function build() {
  const R = mulberry32(20261113);
  const pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)];
  const int = (a: number, b: number) => a + Math.floor(R() * (b - a + 1));
  const hoje = startOfDay(new Date());
  const iso = (d: Date) => d.toISOString().slice(0, 10);

  const veiculos: Veiculo[] = [
    { id: "v1", placa: "QRS4T56", modelo: "Chevrolet Onix 1.0", tipo: "carro", cat: "B", status: "ativo", kmMes: 1480, custoKm: 2.8, revisaoEmDias: 41 },
    { id: "v2", placa: "TUV7W89", modelo: "Hyundai HB20 1.0", tipo: "carro", cat: "B", status: "ativo", kmMes: 1395, custoKm: 2.9, revisaoEmDias: 12 },
    { id: "v3", placa: "BCD2E34", modelo: "Fiat Mobi 1.0", tipo: "carro", cat: "B", status: "ativo", kmMes: 1210, custoKm: 2.6, revisaoEmDias: 63 },
    { id: "v4", placa: "FGH5J67", modelo: "Fiat Argo 1.0", tipo: "carro", cat: "B", status: "ativo", kmMes: 1330, custoKm: 2.85, revisaoEmDias: 5 },
    { id: "v5", placa: "KLM8N90", modelo: "Renault Kwid 1.0", tipo: "carro", cat: "B", status: "manutenção", kmMes: 420, custoKm: 3.1, revisaoEmDias: 0 },
    { id: "v6", placa: "PQR1S23", modelo: "Honda CG 160", tipo: "moto", cat: "A", status: "ativo", kmMes: 860, custoKm: 1.2, revisaoEmDias: 27 },
    { id: "v7", placa: "WXY3Z45", modelo: "Honda Biz 125", tipo: "moto", cat: "A", status: "ativo", kmMes: 790, custoKm: 1.1, revisaoEmDias: 34 },
  ];
  const instrutores: Instrutor[] = [
    { id: "i1", nome: "Marcos Pereira", cat: "B", veiculoId: "v1", desde: "2019", nota: 4.8 },
    { id: "i2", nome: "Sandra Lopes", cat: "B", veiculoId: "v2", desde: "2021", nota: 4.9 },
    { id: "i3", nome: "Roberto Alves", cat: "B", veiculoId: "v3", desde: "2018", nota: 4.5 },
    { id: "i4", nome: "Juliana Reis", cat: "B", veiculoId: "v4", desde: "2023", nota: 4.7 },
    { id: "i5", nome: "Paulo Mendes", cat: "A", veiculoId: "v6", desde: "2020", nota: 4.6 },
    { id: "i6", nome: "Fábio Cunha", cat: "A", veiculoId: "v7", desde: "2022", nota: 4.4 },
  ];
  const planos = [
    { nome: "Cat. B · 6x boleto", preco: 2890 },
    { nome: "Cat. B · à vista", preco: 2745 },
    { nome: "Cat. A · 6x boleto", preco: 1690 },
    { nome: "Cat. B · 10x cartão", preco: 3050 },
  ];
  const origens = ["Instagram", "Indicação", "Google", "WhatsApp direto", "Faixada/panfleto"];

  // ---- Alunos
  const alunos: Aluno[] = [];
  for (let i = 0; i < 148; i++) {
    const dias = int(2, 260);
    const cat: Cat = R() < 0.27 ? "A" : "B";
    const instr = pick(instrutores.filter((x) => x.cat === cat));
    let fase: Fase;
    if (dias < 18) fase = "Teórico";
    else if (dias < 55) fase = R() < 0.55 ? "Teórico" : "Prático";
    else if (dias < 110) fase = pick<Fase>(["Prático", "Prático", "Prático", "Aguardando prova", "Parado"]);
    else fase = pick<Fase>(["Aprovado", "Aprovado", "Aprovado", "Aguardando prova", "Parado", "Evadido", "Prático"]);
    const plano = cat === "A" ? planos[2] : pick([planos[0], planos[0], planos[1], planos[3]]);
    const feitas = fase === "Teórico" ? 0 : fase === "Aprovado" ? int(18, 24) : fase === "Aguardando prova" ? int(16, 22) : int(2, 17);
    const parado = fase === "Parado" ? int(31, 70) : fase === "Evadido" ? int(75, 160) : fase === "Aprovado" ? int(10, 120) : int(0, 12);
    const ultima = feitas ? iso(addDays(hoje, -parado)) : null;
    const pontos = feitas >= 3 && fase !== "Aprovado" && fase !== "Evadido" ? Math.max(0, Math.round(14 - feitas * 0.55 + (R() * 5 - 2.5))) : null;
    alunos.push({
      id: `a${i + 1}`, nome: `${pick(NOMES)} ${pick(SOBRE)}`, cat, fase, matricula: iso(addDays(hoje, -dias)), ultimaAula: ultima,
      diasParado: parado, aulasFeitas: feitas, aulasPlano: 20, instrutor: instr.nome, pontos, plano: plano.nome,
      origem: pick(origens), inadimplente: fase !== "Evadido" && R() < 0.07,
    });
  }

  // ---- Agenda dos últimos 30 dias
  const agendaDias: { dia: string; feitas: number; faltas: number; remarcadas: number; canceladas: number }[] = [];
  const porInstrutor = instrutores.map((x) => ({ id: x.id, nome: x.nome, cat: x.cat, capacidade: 0, feitas: 0, faltas: 0, remarcadas: 0 }));
  for (let d = 29; d >= 0; d--) {
    const dia = addDays(hoje, -d);
    const dow = dia.getDay();
    if (dow === 0) { agendaDias.push({ dia: iso(dia), feitas: 0, faltas: 0, remarcadas: 0, canceladas: 0 }); continue; }
    const cap = dow === 6 ? 5 : 8;
    let f = 0, fa = 0, re = 0, ca = 0;
    porInstrutor.forEach((p) => {
      const ocup = 0.58 + R() * 0.36 - (p.id === "i3" ? 0.12 : 0) + (p.id === "i2" ? 0.05 : 0);
      const marcadas = Math.round(cap * ocup);
      const faltas = Math.round(marcadas * (0.05 + R() * 0.08));
      const rem = Math.round(marcadas * (0.04 + R() * 0.07));
      const feitas = Math.max(0, marcadas - faltas - rem);
      p.capacidade += cap; p.feitas += feitas; p.faltas += faltas; p.remarcadas += rem;
      f += feitas; fa += faltas; re += rem; ca += R() < 0.1 ? 1 : 0;
    });
    agendaDias.push({ dia: iso(dia), feitas: f, faltas: fa, remarcadas: re, canceladas: ca });
  }
  const hojeAulas: AulaHoje[] = [];
  const horas = ["07:00", "08:00", "09:00", "10:00", "11:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"];
  const agora = new Date().getHours();
  horas.forEach((h) => {
    const instr = pick(instrutores);
    const hh = Number(h.slice(0, 2));
    const status: AulaHoje["status"] = hh < agora ? (R() < 0.1 ? "faltou" : "feita") : hh === agora ? "agora" : "agendada";
    const alu = pick(alunos.filter((a) => a.fase === "Prático" && a.cat === instr.cat));
    hojeAulas.push({ hora: h, aluno: alu?.nome ?? "—", instrutor: instr.nome, veiculo: veiculos.find((v) => v.id === instr.veiculoId)!.placa, status });
  });
  // mapa de calor semana x faixa horária (0..1)
  const faixas = ["07–09", "09–11", "11–13", "13–15", "15–17", "17–19", "19–21"];
  const dias = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const calor = dias.map((_, di) => faixas.map((__, fi) => {
    const base = fi === 0 || fi === 5 ? 0.88 : fi === 2 ? 0.45 : fi === 6 ? 0.55 : 0.72;
    return Math.max(0.12, Math.min(1, base + (R() - 0.5) * 0.28 - (di === 5 ? 0.22 : 0)));
  }));

  // ---- Financeiro
  const meses: string[] = [];
  for (let m = 5; m >= 0; m--) {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - m, 1);
    meses.push(d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""));
  }
  const recebido = [78400, 84900, 91200, 88300, 97600, 0].map((v, i) => (i < 5 ? v : Math.round(61800 * Math.min(1, hoje.getDate() / 20 + 0.45))));
  const previsto = [86000, 90500, 96800, 97100, 103400, 106200];
  const pctDespesa: Record<string, number> = { "Folha e comissões": 0.37, Combustível: 0.07, Manutenção: 0.04, Aluguel: 0.06, Impostos: 0.08, Marketing: 0.05, "Taxas (Detran, cartão)": 0.035, Outros: 0.03 };
  const despesaTotal = recebido.map((r) => Math.round(r * (0.69 + R() * 0.05)));
  const despesaPorCat = Object.entries(pctDespesa).map(([cat, p]) => ({ cat, valor: Math.round(recebido[4] * p * 1.0) }));

  const parcelas: Parcela[] = [];
  let nVenc = 0;
  alunos.filter((a) => a.fase !== "Evadido" && a.fase !== "Aprovado").slice(0, 70).forEach((a, i) => {
    const venc = nVenc < 18 && (a.inadimplente || R() < 0.12);
    if (venc) nVenc++;
    const atraso = venc ? (a.inadimplente ? int(8, 62) : int(1, 14)) : 0;
    const off = venc ? -atraso : int(0, 25);
    parcelas.push({ id: `p${i}`, aluno: a.nome, valor: a.cat === "A" ? 282 : 482, vence: iso(addDays(hoje, off)), forma: pick(["Boleto", "Boleto", "Pix", "Cartão"]), status: venc ? "vencida" : "aberta", atraso });
  });
  parcelas.sort((x, y) => (x.vence < y.vence ? -1 : 1));

  const fornecedores = [
    { nome: "Posto Rota 116", categoria: "Combustível", total: 7210 }, { nome: "Auto Peças Bandeirante", categoria: "Manutenção", total: 3980 },
    { nome: "Imobiliária Central", categoria: "Aluguel", total: 6200 }, { nome: "Contabilidade Prisma", categoria: "Impostos", total: 2400 },
    { nome: "Agência Giro Digital", categoria: "Marketing", total: 4800 }, { nome: "Oficina do Zé", categoria: "Manutenção", total: 2150 },
    { nome: "Seguradora Estrada Segura", categoria: "Seguro da frota", total: 3320 }, { nome: "Papelaria e Material", categoria: "Outros", total: 640 },
  ];
  const contas: Conta[] = [];
  const dd = [-3, -1, 0, 0, 2, 3, 5, 6, 8, 10, 12, 15, 18, 21, 25];
  dd.forEach((off, i) => {
    const f = fornecedores[i % fornecedores.length];
    contas.push({ id: `c${i}`, fornecedor: f.nome, categoria: f.categoria, valor: Math.round((f.total / 2) * (0.7 + R() * 0.6)), vence: iso(addDays(hoje, off)), status: off < 0 ? "vencida" : off === 0 ? "vence hoje" : "a vencer" });
  });
  const boletos: Boleto[] = parcelas.filter((p) => p.forma === "Boleto").slice(0, 22).map((p, i) => ({ id: `b${i}`, aluno: p.aluno, valor: p.valor, vence: p.vence, status: p.status === "vencida" ? "vencido" : R() < 0.35 ? "pago" : "aberto" }));
  const digitais = [{ forma: "Pix", pct: 52, taxa: 0.0099 }, { forma: "Cartão", pct: 31, taxa: 0.0349 }, { forma: "Boleto", pct: 17, taxa: 0.0 }];

  // ---- Teórico
  const turmas: Turma[] = [
    { id: "t1", nome: "Legislação de trânsito · manhã", horario: "Seg/Qua 08:00", vagas: 30, matriculados: 27, presenca: 86, proxima: "Seg 08:00" },
    { id: "t2", nome: "Legislação de trânsito · noite", horario: "Ter/Qui 19:00", vagas: 30, matriculados: 22, presenca: 74, proxima: "Ter 19:00" },
    { id: "t3", nome: "Direção defensiva", horario: "Sex 14:00", vagas: 25, matriculados: 24, presenca: 91, proxima: "Sex 14:00" },
    { id: "t4", nome: "Primeiros socorros", horario: "Sáb 09:00", vagas: 25, matriculados: 14, presenca: 68, proxima: "Sáb 09:00" },
    { id: "t5", nome: "Mecânica básica e meio ambiente", horario: "Qua 19:00", vagas: 25, matriculados: 19, presenca: 79, proxima: "Qua 19:00" },
  ];

  // ---- Captação
  const leadsMes = [96, 104, 118, 112, 131, 74];
  const matrMes = [31, 33, 38, 36, 44, 23];
  const gasto: Record<string, number> = { Instagram: 2600, Indicação: 0, Google: 1400, "WhatsApp direto": 0, "Faixada/panfleto": 800 };
  const fatia: Record<string, number> = { Instagram: 0.32, Indicação: 0.26, Google: 0.19, "WhatsApp direto": 0.14, "Faixada/panfleto": 0.09 };
  const conv: Record<string, number> = { Instagram: 0.24, Indicação: 0.52, Google: 0.28, "WhatsApp direto": 0.37, "Faixada/panfleto": 0.18 };
  const totalLeads = leadsMes[4];
  const porOrigem = origens.map((o) => {
    const leads = Math.round(totalLeads * fatia[o]);
    const mat = Math.round(leads * conv[o]);
    return { origem: o, leads, matriculas: mat, conversao: Math.round((mat / leads) * 100), gasto: gasto[o], custo: mat && gasto[o] ? Math.round(gasto[o] / mat) : 0 };
  });
  const funil = [
    { etapa: "Leads", valor: totalLeads }, { etapa: "Contato feito", valor: Math.round(totalLeads * 0.83) },
    { etapa: "Visita ou aula experimental", valor: Math.round(totalLeads * 0.46) }, { etapa: "Matrícula", valor: porOrigem.reduce((s, x) => s + x.matriculas, 0) },
  ];

  // ---- Provas
  const provas = [{ tent: 21, ok: 14 }, { tent: 24, ok: 17 }, { tent: 27, ok: 19 }, { tent: 25, ok: 18 }, { tent: 30, ok: 22 }, { tent: 14, ok: 10 }];

  return { hoje: iso(hoje), meses, veiculos, instrutores, planos, alunos, agendaDias, porInstrutor, hojeAulas, calor, faixas, dias, recebido, previsto, despesaTotal, despesaPorCat, parcelas, contas, boletos, digitais, fornecedores, turmas, leadsMes, matrMes, porOrigem, funil, provas, origens, leadsExtra: 0, leadsNovos: [] as Lead[], registros: [] as RegistroFrota[], lancamentos: [] as Lancamento[] };
}

export type Sim = ReturnType<typeof build>;
let cache: Sim | null = null;
export function getSim() {
  return (cache ??= build());
}

/* ---------- Derivados ---------- */

export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
export const brlK = (n: number) => (n >= 1000 ? `R$ ${(n / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil` : brl(n));
export const dataCurta = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

export function metricas(s: Sim = getSim()) {
  const ativos = s.alunos.filter((a) => !["Evadido", "Aprovado"].includes(a.fase));
  const parados = s.alunos.filter((a) => a.fase === "Parado");
  const doMes = s.alunos.filter((a) => a.matricula.slice(0, 7) === s.hoje.slice(0, 7));
  const vencidas = s.parcelas.filter((p) => p.status === "vencida");
  const vencidoValor = vencidas.reduce((t, p) => t + p.valor, 0);
  const abertoValor = s.parcelas.reduce((t, p) => t + p.valor, 0);
  const ult = s.provas[4];
  const feitas30 = s.agendaDias.reduce((t, d) => t + d.feitas, 0);
  const cap30 = s.porInstrutor.reduce((t, p) => t + p.capacidade, 0);
  const marcadas30 = s.porInstrutor.reduce((t, p) => t + p.feitas + p.faltas + p.remarcadas, 0);
  const faltas30 = s.agendaDias.reduce((t, d) => t + d.faltas, 0);
  const frotaAtiva = s.veiculos.filter((v) => v.status === "ativo");
  const ocupFrota = pct(feitas30, cap30);
  const custoFrota = s.veiculos.reduce((t, v) => t + v.kmMes * v.custoKm, 0);
  const mes = s.recebido.length - 1;
  const receitaMes = s.recebido[mes];
  const lucro = s.recebido[4] - s.despesaTotal[4];
  return {
    ativos: ativos.length, parados: parados.length, matriculasMes: doMes.length, evadidos: s.alunos.filter((a) => a.fase === "Evadido").length,
    aprovacao: pct(ult.ok, ult.tent), receitaMes, previstoMes: s.previsto[mes], vencidoValor, abertoValor, inadimplencia: pct(vencidoValor, s.previsto[s.previsto.length - 1]),
    feitas30, cap30, marcadas30, faltas30, faltaPct: pct(faltas30, marcadas30), ocupAgenda: pct(feitas30, cap30), ocupFrota, frotaAtiva: frotaAtiva.length, frotaTotal: s.veiculos.length,
    custoPorAula: feitas30 ? Math.round(custoFrota / feitas30) : 0, lucroUltimoMes: lucro, margem: pct(lucro, s.recebido[4]),
    ticket: Math.round(s.recebido[4] / Math.max(1, s.matrMes[4])), leads: s.leadsMes[4] + s.leadsExtra, conversao: pct(s.matrMes[4], s.leadsMes[4]),
  };
}
