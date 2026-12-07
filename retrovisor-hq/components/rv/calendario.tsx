"use client";

import { useMemo } from "react";
import { toast } from "sonner";
import { EventManager, type Event } from "@/components/ui/event-manager";
import { CORES_EVENTO, ETIQUETAS_EVENTO, TIPOS_EVENTO, type EventoAgenda } from "@/lib/agenda-eventos";

const p2 = (n: number) => String(n).padStart(2, "0");
const local = (d: Date) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}T${p2(d.getHours())}:${p2(d.getMinutes())}`;

async function chamar(url: string, metodo: "POST" | "PUT" | "DELETE", corpo?: unknown) {
  try {
    const r = await fetch(url, { method: metodo, headers: { "content-type": "application/json" }, body: corpo ? JSON.stringify(corpo) : undefined });
    if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { erro?: string }).erro ?? "Não consegui salvar.");
    return true;
  } catch (e) {
    toast.error(e instanceof Error ? e.message : "Erro ao salvar.");
    return false;
  }
}

const paraApi = (e: Partial<Event> & { id: string }) => ({
  id: e.id, title: e.title ?? "", description: e.description ?? "", inicio: e.startTime ? local(e.startTime) : "", fim: e.endTime ? local(e.endTime) : "",
  color: e.color ?? "blue", category: e.category ?? "", tags: e.tags ?? [],
});

/** Calendário da autoescola: aulas, teórico, provas, revisões e vencimentos. Alterações ficam salvas. */
export function CalendarioAgenda({ eventos }: { eventos: EventoAgenda[] }) {
  const lista = useMemo<Event[]>(
    () => eventos.map((e) => ({ id: e.id, title: e.title, description: e.description, startTime: new Date(e.inicio), endTime: new Date(e.fim), color: e.color, category: e.category, tags: e.tags })),
    [eventos],
  );
  return (
    <div className="glass rounded-[var(--radius-card)] border p-4 md:p-5">
      <EventManager
        events={lista}
        categories={TIPOS_EVENTO}
        colors={CORES_EVENTO}
        availableTags={ETIQUETAS_EVENTO}
        defaultView="month"
        onEventCreate={async (e) => { if (await chamar("/api/dados/eventos", "POST", paraApi(e))) toast.success("Evento salvo."); }}
        onEventUpdate={async (id, e) => { await chamar("/api/dados/eventos", "PUT", paraApi({ ...e, id })); }}
        onEventDelete={async (id) => { await chamar("/api/dados/removidos", "POST", { id }); }}
      />
    </div>
  );
}
