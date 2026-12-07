import { Link2, Megaphone, Percent, Target, Users } from "lucide-react";
import { NovoRegistro } from "@/components/rv/novo";
import { brl, metricas } from "@/lib/sim";
import { simComDados } from "@/lib/dados";
import { Panel } from "@/components/hq/primitives";
import { KpiCard, KpiRow, MainRow, Stack } from "@/components/hq/kit";
import { AreaHead, Funil } from "@/components/rv/auto";
import { Tendencia } from "@/components/rv/graficos";
import { COR } from "@/lib/cores";
import { Tabela, type Col, type Linha } from "@/components/rv/tabela";

export default async function Captacao() {
  const s = await simComDados();
  const m = metricas(s);
  const comGasto = s.porOrigem.filter((o) => o.gasto > 0);
  const gastoTotal = s.porOrigem.reduce((t, o) => t + o.gasto, 0);
  const matTotal = s.porOrigem.reduce((t, o) => t + o.matriculas, 0);
  const melhor = [...s.porOrigem].sort((a, b) => b.conversao - a.conversao)[0];

  const linhas: Linha[] = s.porOrigem.map((o) => ({ origem: o.origem, leads: o.leads, mat: o.matriculas, conv: o.conversao, gasto: o.gasto || null, custo: o.custo || null }));
  const cols: Col[] = [
    { key: "origem", label: "Origem" }, { key: "leads", label: "Leads", kind: "num", align: "right" }, { key: "mat", label: "Matrículas", kind: "num", align: "right" },
    { key: "conv", label: "Conversão", kind: "bar", tone: "ok" }, { key: "gasto", label: "Investido", kind: "brl", align: "right" }, { key: "custo", label: "Custo por matrícula", kind: "brl", align: "right" },
  ];
  const leadsLinhas: Linha[] = s.leadsNovos.map((l) => ({ uid: l.id, nome: l.nome, origem: l.origem, contato: l.contato || null, obs: l.obs || null, quando: l.criadoEm.slice(0, 10).split("-").reverse().slice(0, 2).join("/") }));
  const colsLeads: Col[] = [{ key: "nome", label: "Nome" }, { key: "origem", label: "Origem" }, { key: "contato", label: "Contato" }, { key: "obs", label: "Observação" }, { key: "quando", label: "Lançado em" }];
  const links: Linha[] = [
    { nome: "Matrícula Cat. B", url: "autoescolamodelo.com.br/matricula-b", cliques: 412, cadastros: 58 },
    { nome: "Matrícula Cat. A (moto)", url: "autoescolamodelo.com.br/matricula-a", cliques: 188, cadastros: 21 },
    { nome: "Aula avulsa e reciclagem", url: "autoescolamodelo.com.br/avulsa", cliques: 96, cadastros: 14 },
    { nome: "Link do Instagram", url: "autoescolamodelo.com.br/insta", cliques: 530, cadastros: 44 },
  ];
  const colsLinks: Col[] = [
    { key: "nome", label: "Link de cadastro" }, { key: "url", label: "Endereço" }, { key: "cliques", label: "Cliques", kind: "num", align: "right" }, { key: "cadastros", label: "Cadastros", kind: "num", align: "right" },
  ];

  return (
    <Stack>
      <AreaHead icon={Megaphone} title="Captação" sub="De onde vêm os alunos e quanto custa cada matrícula" right={<NovoRegistro colecao="leads" titulo="Novo lead" botao="Novo lead" descricao="Pessoa interessada em tirar a CNH" />} />
      <KpiRow>
        <KpiCard label="Leads no mês" icon={Users} tone="blue" value={m.leads} legend="contatos no último mês fechado" />
        <KpiCard label="Conversão" icon={Percent} tone="green" value={`${m.conversao}%`} legend="lead que vira matrícula" />
        <KpiCard label="Custo por matrícula" icon={Target} tone="orange" value={brl(matTotal ? Math.round(gastoTotal / matTotal) : 0)} legend={`${brl(gastoTotal)} investidos no mês`} />
        <KpiCard label="Melhor origem" icon={Link2} tone="violet" value={melhor.origem} legend={`${melhor.conversao}% de conversão`} />
      </KpiRow>
      <MainRow
        hero={<Panel title="Leads e matrículas por mês"><Tendencia data={s.meses.map((x, i) => ({ x, Leads: s.leadsMes[i], Matrículas: s.matrMes[i] }))} series={[{ key: "Leads", label: "Leads", color: COR.azul }, { key: "Matrículas", label: "Matrículas", color: COR.verde }]} /></Panel>}
        side={<Panel title="Funil do último mês"><Funil etapas={s.funil} /></Panel>}
      />
      <Panel title="Por origem"><Tabela cols={cols} rows={linhas} /><p className="text-fg-3 mt-3 text-[11.5px]">Indicação converte mais do dobro do Instagram e custa zero: peça indicação a cada aluno aprovado. {comGasto.length} origens têm investimento.</p></Panel>
      <Panel title="Leads lançados por você" action={<span className="text-fg-3 text-[12px]">somam em Leads no mês</span>}>
        <Tabela cols={colsLeads} rows={leadsLinhas} busca={["nome", "origem"]} remover="leads" vazio="Nenhum lead lançado ainda. Use Novo lead no topo." />
      </Panel>
      <Panel title="Links de cadastro"><Tabela cols={colsLinks} rows={links} /></Panel>
    </Stack>
  );
}
