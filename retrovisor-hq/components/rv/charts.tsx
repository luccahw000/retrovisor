"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type MinutoPonto = { min: string; faltas: number; atencao: number };

/** Ocorrências por minuto da aula, empilhadas: faltas e atenção. */
export function PorMinuto({ data }: { data: MinutoPonto[] }) {
  return (
    <div className="h-[220px] w-full min-w-0">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: -22, bottom: 0 }} barCategoryGap="28%">
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
          <XAxis dataKey="min" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--fg-3)" }} />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--fg-3)" }} />
          <Tooltip
            cursor={{ fill: "var(--surface-2)" }}
            contentStyle={{ borderRadius: 12, border: "1px solid var(--line)", background: "var(--surface)", fontSize: 12 }}
            labelFormatter={(l) => `Minuto ${l}`}
          />
          <Bar isAnimationActive={false} dataKey="atencao" name="Atenção" stackId="a" fill="var(--chart-5)" radius={[0, 0, 0, 0]} />
          <Bar isAnimationActive={false} dataKey="faltas" name="Faltas" stackId="a" fill="var(--tag-rose)" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
