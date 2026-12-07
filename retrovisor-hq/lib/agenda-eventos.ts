// Eventos do calendário da agenda (simulados). Datas em texto local "AAAA-MM-DDTHH:MM", sem fuso,
// para o navegador interpretar no horário de quem está olhando.
import { addDays, brl, type Sim } from "./sim";

export type EventoAgenda = {
  id: string;
  title: string;
  description: string;
  inicio: string;
  fim: string;
  color: string;
  category: string;
  tags: string[];
};

export const TIPOS_EVENTO = ["Aula prática", "Aula teórica", "Prova", "Manutenção", "Financeiro", "Outro"];
export const ETIQUETAS_EVENTO = ["Cat. A", "Cat. B", "Primeira aula", "Reagendada", "Importante"];
export const CORES_EVENTO = [
  { name: "Cat. B (azul)", value: "blue", bg: "bg-blue-500", text: "text-blue-700" },
  { name: "Cat. A (roxo)", value: "purple", bg: "bg-purple-500", text: "text-purple-700" },
  { name: "Teórico (verde)", value: "green", bg: "bg-green-500", text: "text-green-700" },
  { name: "Prova (laranja)", value: "orange", bg: "bg-orange-500", text: "text-orange-700" },
  { name: "Financeiro (rosa)", value: "pink", bg: "bg-pink-500", text: "text-pink-700" },
  { name: "Manutenção (vermelho)", value: "red", bg: "bg-red-500", text: "text-red-700" },
];

function rng(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const p2 = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
const hm = (h: number, m = 0) => `${p2(h)}:${p2(m)}`;
const DIAS_PT: Record<string, number> = { Dom: 0, Seg: 1, Ter: 2, Qua: 3, Qui: 4, Sex: 5, Sáb: 6, Sab: 6 };

export function gerarEventos(s: Sim): EventoAgenda[] {
  const R = rng(777);
  const out: EventoAgenda[] = [];
  const hoje = new Date(s.hoje + "T12:00:00");
  const alunosPratica = (cat: string) => s.alunos.filter((a) => (a.fase === "Prático" || a.fase === "Aguardando prova") && a.cat === cat);
  const primeiro = (n: string) => n.split(" ")[0];
  const HORAS = [7, 8, 9, 10, 11, 13, 14, 15, 16, 17, 18, 19];

  for (let off = -20; off <= 35; off++) {
    const dia = addDays(hoje, off);
    const dow = dia.getDay();
    if (dow === 0) continue;
    const dstr = ymd(dia);

    // aulas práticas
    s.instrutores.forEach((ins) => {
      const lista = alunosPratica(ins.cat);
      if (!lista.length) return;
      const n = dow === 6 ? 2 : 2 + Math.floor(R() * 2);
      const horas = [...HORAS].sort(() => R() - 0.5).slice(0, n).sort((a, b) => a - b);
      horas.forEach((h, i) => {
        const al = lista[Math.floor(R() * lista.length)];
        const reag = R() < 0.08;
        out.push({
          id: `a-${dstr}-${ins.id}-${i}`,
          title: `Aula · ${primeiro(al.nome)} (${primeiro(ins.nome)})`,
          description: `${al.nome} com ${ins.nome}. Veículo ${s.veiculos.find((v) => v.id === ins.veiculoId)?.placa ?? ""}.`,
          inicio: `${dstr}T${hm(h)}`, fim: `${dstr}T${hm(h, 50)}`,
          color: ins.cat === "A" ? "purple" : "blue", category: "Aula prática",
          tags: [`Cat. ${ins.cat}`, ...(reag ? ["Reagendada"] : [])],
        });
      });
    });

    // aulas teóricas
    s.turmas.forEach((t) => {
      const [dias, hora] = [t.horario.split(" ")[0], t.horario.split(" ")[1] ?? "19:00"];
      const lista = dias.split("/").map((x) => DIAS_PT[x]);
      if (!lista.includes(dow)) return;
      const [hh, mm] = hora.split(":").map(Number);
      out.push({
        id: `t-${dstr}-${t.id}`, title: t.nome, description: `${t.matriculados} de ${t.vagas} vagas preenchidas.`,
        inicio: `${dstr}T${hm(hh, mm || 0)}`, fim: `${dstr}T${hm(hh + 1, mm || 0)}`, color: "green", category: "Aula teórica", tags: [],
      });
    });

    // provas práticas (ter e qui)
    if (dow === 2 || dow === 4) {
      out.push({ id: `p-${dstr}`, title: `Prova prática · ${3 + Math.floor(R() * 3)} alunos`, description: "Exame no Detran com a frota da escola.", inicio: `${dstr}T14:00`, fim: `${dstr}T17:00`, color: "orange", category: "Prova", tags: ["Importante"] });
    }
  }

  // revisões de veículos
  s.veiculos.forEach((v) => {
    const quando = v.status === "manutenção" ? 1 : v.revisaoEmDias;
    if (quando > 35) return;
    const d = ymd(addDays(hoje, quando));
    out.push({ id: `m-${v.id}`, title: `Revisão · ${v.placa}`, description: `${v.modelo}: agende a oficina para não parar a agenda.`, inicio: `${d}T08:00`, fim: `${d}T10:00`, color: "red", category: "Manutenção", tags: ["Importante"] });
  });

  // vencimentos importantes
  s.contas.filter((c) => c.vence >= ymd(addDays(hoje, -20))).forEach((c) => {
    out.push({ id: `f-${c.id}`, title: `Vence · ${c.fornecedor}`, description: `${c.categoria}: ${brl(c.valor)}.`, inicio: `${c.vence}T09:00`, fim: `${c.vence}T09:30`, color: "pink", category: "Financeiro", tags: [] });
  });

  return out;
}
