import Link from "next/link";
import { CATEGORIAS_DESPESA, CATEGORIAS_RECEITA } from "@/lib/schemas";
import { NovoRegistro } from "@/components/rv/novo";
import { ArrowUpRight, Car, CalendarDays, GraduationCap, LayoutDashboard, Megaphone, ScanEye, Users, Wallet, CircleDollarSign, Percent, UserCheck, Target } from "lucide-react";
import { brl, metricas } from "@/lib/sim";
import { simComDados } from "@/lib/dados";
import { listarAulas, resumir } from "@/lib/aulas";
import { Panel } from "@/components/hq/primitives";
import { KpiCard, KpiRow, MainRow, Stack } from "@/components/hq/kit";
import { Alertas, AreaHead, type Alerta } from "@/components/rv/auto";
import { Tendencia } from "@/components/rv/graficos";
import { COR } from "@/lib/cores";

export default async function Inicio() {
  const s = await simComDados();
  const m = metricas(s);
  const aulas = await listarAulas();
  const emRevisao = aulas.reduce((t, a) => t + resumir(a).pendentes + resumir(a).contestadas, 0);
  const venc = s.parcelas.filter((p) => p.status === "vencida");
  const contasVenc = s.contas.filter((c) => c.status === "vencida" || c.status === "vence hoje");
  const turmasFracas = s.turmas.filter((t) => t.matriculados / t.vagas < 0.6);
  const revisaoPerto = s.veiculos.filter((v) => v.status === "ativo" && v.revisaoEmDias <= 7);
  const emManut = s.veiculos.filter((v) => v.status === "manutenção");

  const alertas: Alerta[] = [];
  if (m.inadimplencia >= 8) alertas.push({ nivel: "crit", titulo: `${brl(m.vencidoValor)} em atraso`, detalhe: `${venc.length} parcelas vencidas (${m.inadimplencia}% da receita do mês)`, href: "/financeiro?aba=receber" });
  if (contasVenc.length) alertas.push({ nivel: "warn", titulo: `${contasVenc.length} contas a pagar vencidas ou vencendo hoje`, detalhe: brl(contasVenc.reduce((t, c) => t + c.valor, 0)), href: "/financeiro?aba=pagar" });
  if (m.parados) alertas.push({ nivel: "warn", titulo: `${m.parados} alunos parados há mais de 30 dias`, detalhe: "risco de evasão: vale ligar esta semana", href: "/alunos?aba=risco" });
  if (emManut.length) alertas.push({ nivel: "warn", titulo: `${emManut.length} veículo em manutenção`, detalhe: `${emManut[0].modelo} (${emManut[0].placa}): a agenda perde horários`, href: "/frota" });
  if (revisaoPerto.length) alertas.push({ nivel: "info", titulo: `Revisão em até 7 dias: ${revisaoPerto.map((v) => v.placa).join(", ")}`, detalhe: "agende para não parar a frota", href: "/frota" });
  if (turmasFracas.length) alertas.push({ nivel: "info", titulo: `${turmasFracas.length} turma teórica com menos de 60% das vagas`, detalhe: turmasFracas[0].nome, href: "/teorico" });
  if (emRevisao) alertas.push({ nivel: "info", titulo: `${emRevisao} ocorrências de aula esperando revisão`, detalhe: "Retrovisor: clipes de 30 s para o instrutor decidir", href: "/revisao" });

  const serie = s.meses.map((x, i) => ({ x, Recebido: i < 5 ? s.recebido[i] : null, Previsto: s.previsto[i], Despesas: i < 5 ? s.despesaTotal[i] : null }));
  const hoje = s.hojeAulas;

  const atalhos = [
    { href: "/alunos", icon: Users, nome: "Alunos", v: `${m.ativos} ativos`, sub: `${m.parados} parados` },
    { href: "/agenda", icon: CalendarDays, nome: "Agenda", v: `${m.ocupAgenda}% ocupada`, sub: `${m.faltaPct}% de faltas` },
    { href: "/financeiro", icon: Wallet, nome: "Financeiro", v: brl(m.receitaMes), sub: `${m.inadimplencia}% inadimplência` },
    { href: "/frota", icon: Car, nome: "Frota", v: `${m.frotaAtiva}/${m.frotaTotal} ativos`, sub: `${brl(m.custoPorAula)} por aula` },
    { href: "/teorico", icon: GraduationCap, nome: "Teórico", v: `${s.turmas.length} turmas`, sub: `${Math.round((s.turmas.reduce((t, x) => t + x.matriculados, 0) / s.turmas.reduce((t, x) => t + x.vagas, 0)) * 100)}% das vagas` },
    { href: "/captacao", icon: Megaphone, nome: "Captação", v: `${m.leads} leads`, sub: `${m.conversao}% viram matrícula` },
    { href: "/ensino", icon: ScanEye, nome: "Retrovisor", v: `${emRevisao} em revisão`, sub: "aula com IA" },
  ];

  return (
    <Stack>
      <AreaHead icon={LayoutDashboard} title="Visão geral" sub="O que o dono olha toda manhã" right={
        <>
          <NovoRegistro contorno colecao="lancamentos" titulo="Nova receita" botao="Receita" descricao="Valor que entrou ou vai entrar" fixos={{ tipo: "receita" }} opcoes={{ categoria: CATEGORIAS_RECEITA }} />
          <NovoRegistro contorno colecao="lancamentos" titulo="Nova despesa" botao="Despesa" descricao="Conta paga ou a pagar" fixos={{ tipo: "despesa" }} opcoes={{ categoria: CATEGORIAS_DESPESA }} />
          <NovoRegistro contorno colecao="alunos" titulo="Novo aluno" botao="Aluno" descricao="Matrícula de um aluno novo" opcoes={{ instrutor: s.instrutores.map((i) => i.nome) }} />
        </>
      } />
      <KpiRow>
        <KpiCard label="Receita do mês" icon={CircleDollarSign} tone="green" value={brl(m.receitaMes)} legend={`previsto ${brl(m.previstoMes)}`} />
        <KpiCard label="Alunos ativos" icon={Users} tone="blue" value={m.ativos} legend={`${m.matriculasMes} matrículas neste mês`} />
        <KpiCard label="Inadimplência" icon={Percent} tone="rose" value={`${m.inadimplencia}%`} legend={`${brl(m.vencidoValor)} vencidos`} />
        <KpiCard label="Aprovação na 1ª prova" icon={UserCheck} tone="violet" value={`${m.aprovacao}%`} legend="último mês fechado" />
      </KpiRow>

      <div className="grid gap-3 md:gap-4 xl:grid-cols-12 xl:items-stretch">
        <div className="min-w-0 xl:col-span-8">
          <Panel className="flex h-full flex-col" title="Receita, previsto e despesas" action={<span className="text-fg-3 text-[12px]">6 meses</span>}>
            <Tendencia height={410} money data={serie} series={[{ key: "Recebido", label: "Recebido", color: COR.azul }, { key: "Despesas", label: "Despesas", color: COR.laranja }, { key: "Previsto", label: "Previsto", color: COR.cinza }]} />
            <div className="mt-auto grid grid-cols-3 gap-3 border-t border-line pt-4 text-[12px]">
              <div><p className="text-fg-3">Resultado do último mês</p><p className="text-[18px] font-semibold tnum">{brl(m.lucroUltimoMes)}</p></div>
              <div><p className="text-fg-3">Margem</p><p className="text-[18px] font-semibold tnum">{m.margem}%</p></div>
              <div><p className="text-fg-3">Ticket por matrícula</p><p className="text-[18px] font-semibold tnum">{brl(m.ticket)}</p></div>
            </div>
          </Panel>
        </div>
        <div className="min-w-0 xl:col-span-4">
          <Panel className="h-full" title="Precisa de atenção hoje">
            <Alertas itens={alertas} />
          </Panel>
        </div>
      </div>

      <KpiRow>
        <KpiCard label="Ocupação da agenda" icon={CalendarDays} tone="blue" value={`${m.ocupAgenda}%`} legend="últimos 30 dias" />
        <KpiCard label="Faltas de aluno" icon={Target} tone="amber" value={`${m.faltaPct}%`} legend={`${m.faltas30} aulas perdidas em 30 dias`} />
        <KpiCard label="Ocupação da frota" icon={Car} tone="cyan" value={`${m.ocupFrota}%`} legend={`${m.frotaAtiva} de ${m.frotaTotal} veículos ativos`} />
        <KpiCard label="Conversão de leads" icon={Megaphone} tone="green" value={`${m.conversao}%`} legend={`${m.leads} leads no último mês`} />
      </KpiRow>

      <div className="grid gap-3 md:gap-4 xl:grid-cols-12 xl:items-start">
        <div className="xl:col-span-8">
          <Panel title="Áreas">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {atalhos.map((a) => (
                <Link key={a.href} href={a.href} className="group flex items-center gap-3 rounded-2xl border border-line p-3.5 transition-colors hover:bg-surface-2">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#f5b700]/90 text-black"><a.icon className="size-5" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-semibold">{a.nome}</span>
                    <span className="block text-[13px] tnum">{a.v}</span>
                    <span className="text-fg-3 block text-[11.5px]">{a.sub}</span>
                  </span>
                  <ArrowUpRight className="text-fg-3 size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </Link>
              ))}
            </div>
          </Panel>
        </div>
        <div className="xl:col-span-4">
          <Panel title="Aulas de hoje" action={<Link href="/agenda" className="text-accent text-[12px] font-semibold">Agenda →</Link>}>
            <ul className="space-y-1.5 text-[13px]">
              {hoje.slice(0, 7).map((h) => (
                <li key={h.hora} className="flex items-center justify-between gap-3">
                  <span className="text-fg-3 w-12 tnum">{h.hora}</span>
                  <span className="min-w-0 flex-1 truncate">{h.aluno}</span>
                  <span className={h.status === "faltou" ? "text-crit text-[11.5px]" : h.status === "agora" ? "text-accent text-[11.5px] font-semibold" : h.status === "feita" ? "text-ok text-[11.5px]" : "text-fg-3 text-[11.5px]"}>{h.status === "agendada" ? "agendada" : h.status === "agora" ? "agora" : h.status === "feita" ? "feita" : "faltou"}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </Stack>
  );
}
