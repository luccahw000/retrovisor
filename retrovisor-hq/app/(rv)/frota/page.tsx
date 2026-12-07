import { Bike, Car, CircleDollarSign, Gauge, Wrench } from "lucide-react";
import { Tabela, type Col, type Linha } from "@/components/rv/tabela";
import { NovoRegistro } from "@/components/rv/novo";
import { brl, dataCurta, metricas } from "@/lib/sim";
import { simComDados } from "@/lib/dados";
import { Panel, Pill } from "@/components/hq/primitives";
import { KpiCard, KpiRow, MainRow, Stack } from "@/components/hq/kit";
import { AreaHead, BarraH, Cat, Placa } from "@/components/rv/auto";
import { Barras } from "@/components/rv/graficos";
import { COR } from "@/lib/cores";

export default async function Frota() {
  const s = await simComDados();
  const m = metricas(s);
  const dados = s.veiculos.map((v) => {
    const i = s.instrutores.find((x) => x.veiculoId === v.id);
    const p = s.porInstrutor.find((x) => x.id === i?.id);
    const ocup = p ? Math.round((p.feitas / p.capacidade) * 100) : 0;
    const aulas = p?.feitas ?? 0;
    return { v, instrutor: i?.nome ?? "Reserva", ocup, aulas, custoAula: aulas ? Math.round((v.kmMes * v.custoKm) / aulas) : 0 };
  });
  const regLinhas: Linha[] = s.registros.map((r) => ({ uid: r.id, data: dataCurta(r.data), placa: r.placa, tipo: r.tipo, valor: r.valor, km: r.km || null }));
  const colsReg: Col[] = [{ key: "data", label: "Data" }, { key: "placa", label: "Veículo", kind: "placa" }, { key: "tipo", label: "O que foi" }, { key: "valor", label: "Valor", kind: "brl", align: "right" }, { key: "km", label: "Km", kind: "num", align: "right" }];
  const proximas = s.veiculos.filter((v) => v.status === "ativo" && v.revisaoEmDias <= 15).length;

  return (
    <Stack>
      <AreaHead icon={Car} title="Frota" sub="Veículos, ocupação e custo por aula" right={
        <>
          <NovoRegistro colecao="registros" titulo="Registrar gasto do veículo" botao="Abastecimento / manutenção" descricao="O valor entra nas despesas do mês e os km somam no veículo." opcoes={{ placa: s.veiculos.map((v) => v.placa) }} />
          <NovoRegistro contorno colecao="veiculos" titulo="Novo veículo" botao="Veículo" descricao="Carro ou moto da escola" />
        </>
      } />
      <KpiRow>
        <KpiCard label="Veículos ativos" icon={Car} tone="blue" value={`${m.frotaAtiva}/${m.frotaTotal}`} legend="em condição de dar aula" />
        <KpiCard label="Ocupação média" icon={Gauge} tone="green" value={`${m.ocupFrota}%`} legend="horas de aula ÷ horas disponíveis" />
        <KpiCard label="Custo por aula" icon={CircleDollarSign} tone="orange" value={brl(m.custoPorAula)} legend="combustível e desgaste" />
        <KpiCard label="Revisões em 15 dias" icon={Wrench} tone="amber" value={proximas} legend="agende para não parar" />
      </KpiRow>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 md:gap-4">
        {dados.map(({ v, instrutor, ocup, aulas, custoAula }) => (
          <section key={v.id} className="glass min-w-0 rounded-[var(--radius-card)] border p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[14px] font-semibold">
                  {v.tipo === "moto" ? <Bike className="text-tag-blue size-4" /> : <Car className="text-tag-blue size-4" />}
                  <span className="truncate">{v.modelo}</span>
                </p>
                <p className="text-fg-3 mt-0.5 text-[12px]">{instrutor}</p>
              </div>
              <Cat v={v.cat} />
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <Placa v={v.placa} />
              {v.status === "manutenção" ? <Pill tone="amber">Em manutenção</Pill> : <Pill tone="green">Ativo</Pill>}
            </div>
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-[12px]"><span className="text-fg-3">Ocupação</span><span className="tnum">{ocup}%</span></div>
              <div className="bg-surface-2 h-2 overflow-hidden rounded-full"><div className={ocup >= 70 ? "h-full rounded-full bg-ok" : ocup >= 45 ? "h-full rounded-full bg-accent" : "h-full rounded-full bg-warn"} style={{ width: `${ocup}%` }} /></div>
            </div>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-[12px]">
              <div><dt className="text-fg-3">Km no mês</dt><dd className="text-[14px] font-semibold tnum">{v.kmMes.toLocaleString("pt-BR")}</dd></div>
              <div><dt className="text-fg-3">Por aula</dt><dd className="text-[14px] font-semibold tnum">{aulas ? brl(custoAula) : "—"}</dd></div>
              <div><dt className="text-fg-3">Revisão</dt><dd className={v.revisaoEmDias <= 7 ? "text-crit text-[14px] font-semibold tnum" : "text-[14px] font-semibold tnum"}>{v.status === "manutenção" ? "agora" : `${v.revisaoEmDias} d`}</dd></div>
            </dl>
          </section>
        ))}
      </div>

      <Panel title="Registros de abastecimento e manutenção" action={<span className="text-fg-3 text-[12px]">lançados por você</span>}>
        <Tabela cols={colsReg} rows={regLinhas} remover="registros" vazio="Nenhum registro ainda. Use Abastecimento / manutenção no topo." />
      </Panel>

      <MainRow
        hero={<Panel title="Quilômetros por veículo"><Barras data={dados.map((d) => ({ x: d.v.placa.slice(0, 3), Km: d.v.kmMes }))} series={[{ key: "Km", label: "Km no mês", color: COR.azul }]} height={210} /></Panel>}
        side={<Panel title="Ocupação por veículo"><BarraH fmt={(n) => `${n}%`} itens={dados.filter((d) => d.v.status === "ativo").map((d) => ({ nome: d.v.modelo, valor: d.ocup }))} /></Panel>}
      />
    </Stack>
  );
}
