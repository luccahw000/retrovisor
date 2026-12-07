import { Banknote, CircleDollarSign, Receipt, TrendingUp, Wallet } from "lucide-react";
import { CATEGORIAS_DESPESA, CATEGORIAS_RECEITA } from "@/lib/schemas";
import { NovoRegistro } from "@/components/rv/novo";
import { brl, dataCurta, metricas } from "@/lib/sim";
import { simComDados } from "@/lib/dados";
import { Panel } from "@/components/hq/primitives";
import { KpiCard, KpiRow, MainRow, Stack } from "@/components/hq/kit";
import { AreaHead, AreaTabs, BarraH } from "@/components/rv/auto";
import { Barras, Rosca, Tendencia } from "@/components/rv/graficos";
import { COR } from "@/lib/cores";
import { Tabela, type Col, type Linha } from "@/components/rv/tabela";

const ABAS = [
  { k: "resumo", label: "Resumo" }, { k: "lancamentos", label: "Lançamentos" }, { k: "receber", label: "A receber" }, { k: "pagar", label: "A pagar" },
  { k: "boletos", label: "Boletos" }, { k: "digitais", label: "Pagamentos digitais" }, { k: "fornecedores", label: "Fornecedores" },
];

export default async function Financeiro({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const { aba = "resumo" } = await searchParams;
  const s = await simComDados();
  const m = metricas(s);
  const soma = (a: number[]) => a.reduce((t, x) => t + x, 0);

  const aVencer7 = s.parcelas.filter((p) => p.status === "aberta" && p.vence <= new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const receber: Linha[] = s.parcelas.map((p) => ({
    uid: p.uid ?? null, aluno: p.aluno, valor: p.valor, vence: dataCurta(p.vence), forma: p.forma, status: p.status === "vencida" ? `Vencida há ${p.atraso} d` : "A vencer", sit: p.status === "vencida" ? "Vencida" : "A vencer",
    msg: `Olá, ${p.aluno.split(" ")[0]}! Aqui é da Autoescola Modelo. Identificamos a parcela de ${brl(p.valor)} com vencimento em ${dataCurta(p.vence)}. Podemos te mandar o Pix ou a 2ª via do boleto por aqui?`,
  }));
  const colsReceber: Col[] = [
    { key: "aluno", label: "Aluno" }, { key: "valor", label: "Valor", kind: "brl", align: "right" }, { key: "vence", label: "Vencimento" },
    { key: "forma", label: "Forma", kind: "pill", tones: { Boleto: "gray", Pix: "green", Cartão: "violet" } },
    { key: "status", label: "Situação", kind: "pill", tones: {} },
  ];
  // tom da pílula por texto: recalcula com chave fixa
  receber.forEach((r) => { r.status = String(r.sit); });
  const colsReceber2: Col[] = colsReceber.map((c) => (c.key === "status" ? { key: "sit", label: "Situação", kind: "pill", tones: { Vencida: "rose", "A vencer": "gray" } } : c));

  const pagar: Linha[] = s.contas.map((c) => ({ uid: c.uid ?? null, fornecedor: c.fornecedor, categoria: c.categoria, valor: c.valor, vence: dataCurta(c.vence), status: c.status === "vencida" ? "Vencida" : c.status === "vence hoje" ? "Vence hoje" : "A vencer" }));
  const colsPagar: Col[] = [
    { key: "fornecedor", label: "Fornecedor" }, { key: "categoria", label: "Categoria" }, { key: "valor", label: "Valor", kind: "brl", align: "right" }, { key: "vence", label: "Vencimento" },
    { key: "status", label: "Situação", kind: "pill", tones: { Vencida: "rose", "Vence hoje": "amber", "A vencer": "gray" } },
  ];
  const boletos: Linha[] = s.boletos.map((b) => ({ aluno: b.aluno, valor: b.valor, vence: dataCurta(b.vence), status: b.status === "pago" ? "Pago" : b.status === "aberto" ? "Aberto" : "Vencido" }));
  const colsBol: Col[] = [
    { key: "aluno", label: "Aluno" }, { key: "valor", label: "Valor", kind: "brl", align: "right" }, { key: "vence", label: "Vencimento" },
    { key: "status", label: "Situação", kind: "pill", tones: { Pago: "green", Aberto: "gray", Vencido: "rose" } },
  ];
  const nBol = (st: string) => s.boletos.filter((b) => b.status === st).length;

  const lancLinhas: Linha[] = s.lancamentos.map((l) => ({ uid: l.id, data: dataCurta(l.data), descricao: l.descricao, parte: l.parte || null, categoria: l.categoria, valor: l.valor, tipo: l.tipo === "receita" ? "Receita" : "Despesa", situacao: l.status === "pago" ? "Pago" : "Pendente" }));
  const colsLanc: Col[] = [
    { key: "data", label: "Data" }, { key: "descricao", label: "Descrição" }, { key: "parte", label: "Aluno / fornecedor" }, { key: "categoria", label: "Categoria" },
    { key: "valor", label: "Valor", kind: "brl", align: "right" }, { key: "tipo", label: "Tipo", kind: "pill", tones: { Receita: "green", Despesa: "orange" } },
    { key: "situacao", label: "Situação", kind: "pill", tones: { Pago: "green", Pendente: "amber" } },
  ];
  const margens = [{ nome: "Aula avulsa", valor: 61 }, { nome: "Reciclagem", valor: 52 }, { nome: "Cat. B", valor: 31 }, { nome: "Cat. A (moto)", valor: 28 }];
  const resultado = s.recebido.slice(0, 5).map((r, i) => ({ x: s.meses[i], Resultado: r - s.despesaTotal[i] }));
  const cores = [COR.azul, COR.laranja, COR.roxo, COR.ciano, COR.verde, COR.amarelo, COR.vermelho, COR.cinza];

  return (
    <Stack>
      <AreaHead icon={Wallet} title="Financeiro" sub="Receber, pagar, boletos e resultado" right={
        <>
          <NovoRegistro colecao="lancamentos" titulo="Nova receita" botao="Receita" descricao="Valor que entrou ou vai entrar. Se estiver pendente, aparece em A receber." fixos={{ tipo: "receita" }} opcoes={{ categoria: CATEGORIAS_RECEITA }} />
          <NovoRegistro contorno colecao="lancamentos" titulo="Nova despesa" botao="Despesa" descricao="Conta paga ou a pagar. Se estiver pendente, aparece em A pagar." fixos={{ tipo: "despesa" }} opcoes={{ categoria: CATEGORIAS_DESPESA }} />
        </>
      } />
      <AreaTabs base="/financeiro" abas={ABAS} atual={aba} />

      {aba === "resumo" && (
        <>
          <KpiRow>
            <KpiCard label="Receita do mês" icon={CircleDollarSign} tone="green" value={brl(m.receitaMes)} legend={`previsto ${brl(m.previstoMes)}`} />
            <KpiCard label="Despesas (último mês fechado)" icon={Receipt} tone="orange" value={brl(s.despesaTotal[4])} legend={`${Math.round((s.despesaTotal[4] / s.recebido[4]) * 100)}% da receita`} />
            <KpiCard label="Resultado" icon={TrendingUp} tone="blue" value={brl(m.lucroUltimoMes)} legend={`margem de ${m.margem}%`} />
            <KpiCard label="Em atraso" icon={Banknote} tone="rose" value={brl(m.vencidoValor)} legend={`${m.inadimplencia}% da receita prevista`} />
          </KpiRow>
          <MainRow
            hero={<Panel title="Receita, despesas e previsto"><Tendencia money data={s.meses.map((x, i) => ({ x, Recebido: i < 5 ? s.recebido[i] : null, Despesas: i < 5 ? s.despesaTotal[i] : null, Previsto: s.previsto[i] }))} series={[{ key: "Recebido", label: "Recebido", color: COR.azul }, { key: "Despesas", label: "Despesas", color: COR.laranja }, { key: "Previsto", label: "Previsto", color: COR.cinza }]} /></Panel>}
            side={<Panel title="Para onde vai o dinheiro"><Rosca unit="%" centro={`${Math.round(s.despesaTotal[4] / 1000)}k`} sub="despesas (R$)" data={s.despesaPorCat.map((d, i) => ({ name: d.cat, value: Math.round((d.valor / s.despesaPorCat.reduce((t, x) => t + x.valor, 0)) * 100), color: cores[i] }))} /></Panel>}
          />
          <div className="grid gap-3 md:gap-4 lg:grid-cols-2">
            <Panel title="Resultado por mês"><Barras money data={resultado} series={[{ key: "Resultado", label: "Resultado", color: COR.verde }]} height={200} /></Panel>
            <Panel title="Margem por serviço"><BarraH tone="bg-ok" fmt={(n) => `${n}%`} itens={margens} /><p className="text-fg-3 mt-3 text-[11.5px]">Reciclagem e aula avulsa têm a melhor margem: vale oferecer nos horários vazios.</p></Panel>
          </div>
        </>
      )}

      {aba === "lancamentos" && (
        <Panel title="Seus lançamentos" action={<span className="text-fg-3 text-[12px]">pagos somam no mês; pendentes vão para A receber ou A pagar</span>}>
          <Tabela cols={colsLanc} rows={lancLinhas} busca={["descricao", "parte"]} filtro={{ key: "tipo", label: "Tipo" }} remover="lancamentos" vazio="Nenhum lançamento ainda. Use Receita ou Despesa no topo." />
        </Panel>
      )}

      {aba === "receber" && (
        <>
          <KpiRow>
            <KpiCard label="Em aberto" icon={Wallet} tone="blue" value={brl(m.abertoValor)} legend={`${s.parcelas.length} parcelas`} />
            <KpiCard label="Vencido" icon={Banknote} tone="rose" value={brl(m.vencidoValor)} legend={`${m.inadimplencia}% da receita prevista`} />
            <KpiCard label="Vence em 7 dias" icon={Receipt} tone="amber" value={brl(soma(aVencer7.map((p) => p.valor)))} legend={`${aVencer7.length} parcelas`} />
            <KpiCard label="Recebido no mês" icon={CircleDollarSign} tone="green" value={brl(m.receitaMes)} legend="até hoje" />
          </KpiRow>
          <Panel title="Contas a receber" action={<span className="text-fg-3 text-[12px]">copie a cobrança e cole no WhatsApp</span>}>
            <Tabela cols={colsReceber2} rows={receber} busca={["aluno"]} filtro={{ key: "sit", label: "Situação" }} copiar="Copiar mensagem de cobrança" remover="lancamentos" />
          </Panel>
        </>
      )}

      {aba === "pagar" && (
        <>
          <KpiRow>
            <KpiCard label="A pagar em 30 dias" icon={Receipt} tone="orange" value={brl(soma(s.contas.map((c) => c.valor)))} legend={`${s.contas.length} contas`} />
            <KpiCard label="Vencidas" icon={Banknote} tone="rose" value={brl(soma(s.contas.filter((c) => c.status === "vencida").map((c) => c.valor)))} legend="pagar primeiro" />
            <KpiCard label="Vencem hoje" icon={Wallet} tone="amber" value={brl(soma(s.contas.filter((c) => c.status === "vence hoje").map((c) => c.valor)))} legend={`${s.contas.filter((c) => c.status === "vence hoje").length} contas`} />
            <KpiCard label="Folha e comissões" icon={CircleDollarSign} tone="blue" value={brl(s.despesaPorCat[0].valor)} legend="maior despesa do mês" />
          </KpiRow>
          <Panel title="Contas a pagar"><Tabela cols={colsPagar} rows={pagar} busca={["fornecedor", "categoria"]} filtro={{ key: "status", label: "Situação" }} remover="lancamentos" /></Panel>
        </>
      )}

      {aba === "boletos" && (
        <>
          <KpiRow>
            <KpiCard label="Emitidos" icon={Receipt} tone="blue" value={s.boletos.length} legend="neste período" />
            <KpiCard label="Pagos" icon={CircleDollarSign} tone="green" value={nBol("pago")} legend={`${Math.round((nBol("pago") / s.boletos.length) * 100)}% do total`} />
            <KpiCard label="Abertos" icon={Wallet} tone="amber" value={nBol("aberto")} legend="dentro do prazo" />
            <KpiCard label="Vencidos" icon={Banknote} tone="rose" value={nBol("vencido")} legend="cobrar hoje" />
          </KpiRow>
          <Panel title="Boletos"><Tabela cols={colsBol} rows={boletos} busca={["aluno"]} filtro={{ key: "status", label: "Situação" }} /></Panel>
        </>
      )}

      {aba === "digitais" && (
        <MainRow
          hero={
            <Panel title="Como os alunos pagam">
              <Rosca unit="%" data={s.digitais.map((d, i) => ({ name: d.forma, value: d.pct, color: [COR.verde, COR.roxo, COR.cinza][i] }))} centro="100%" sub="das cobranças" />
            </Panel>
          }
          side={
            <Panel title="Taxas">
              <BarraH tone="bg-warn" fmt={(n) => `${n.toLocaleString("pt-BR")}%`} itens={s.digitais.map((d) => ({ nome: d.forma, valor: +(d.taxa * 100).toFixed(2) }))} />
              <p className="text-fg-3 mt-3 text-[11.5px]">Pix custa menos de um terço do cartão: incentive no atendimento.</p>
            </Panel>
          }
        />
      )}

      {aba === "fornecedores" && (
        <MainRow
          hero={<Panel title="Quanto gastamos por fornecedor"><BarraH fmt={brl} tone="bg-chart-3" itens={[...s.fornecedores].sort((a, b) => b.total - a.total).map((f) => ({ nome: f.nome, valor: f.total, extra: f.categoria }))} /></Panel>}
          side={<Panel title="Total no período"><p className="text-[28px] font-semibold tnum">{brl(soma(s.fornecedores.map((f) => f.total)))}</p><p className="text-fg-3 text-[12px]">{s.fornecedores.length} fornecedores ativos</p></Panel>}
        />
      )}
    </Stack>
  );
}
