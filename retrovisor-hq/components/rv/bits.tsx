import { Pill, type Tone } from "@/components/hq/primitives";
import { GRAVIDADE_LABEL } from "@/lib/regua";
import type { Ocorrencia, Status } from "@/lib/aulas";

const STATUS: Record<Status, { tone: Tone; label: string }> = {
  pendente: { tone: "amber", label: "Em revisão" },
  confirmada: { tone: "rose", label: "Confirmada" },
  rejeitada: { tone: "gray", label: "IA errou" },
  contestada: { tone: "violet", label: "Contestada" },
};

export function StatusPill({ status, categoria }: { status: Status; categoria?: Ocorrencia["categoria"] }) {
  const s = STATUS[status];
  const tone = status === "confirmada" && categoria === "atencao" ? "blue" : s.tone;
  const label = status === "confirmada" && categoria === "atencao" ? "Registrada" : s.label;
  return <Pill tone={tone}>{label}</Pill>;
}

export function TipoPill({ o }: { o: Pick<Ocorrencia, "categoria" | "gravidade"> }) {
  return o.categoria === "falta" ? (
    <Pill tone="rose" dot={false}>
      Falta {o.gravidade ? GRAVIDADE_LABEL[o.gravidade].toLowerCase() : ""}
    </Pill>
  ) : (
    <Pill tone="cyan" dot={false}>
      Atenção
    </Pill>
  );
}

export function CameraPill({ camera }: { camera: Ocorrencia["camera"] }) {
  return (
    <Pill tone="gray" dot={false}>
      {camera === "rua" ? "Rua" : "Cabine"}
    </Pill>
  );
}
