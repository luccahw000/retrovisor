"use client";

// "Daily Bar Chart" do 21st. No HQ os dados, o título e a variação entram por props,
// com linha de meta opcional. O badge "success-light" (arquivo que não veio na colagem)
// virou um span com os tokens ok/crit.

import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";

export type DailyBarPoint = { label: string; tooltip: string; value: number };

export interface ChartBarProps {
  title: string;
  description?: string;
  data: DailyBarPoint[];
  /** Nome da série no tooltip, ex.: "Páginas". */
  seriesLabel: string;
  /** Variação em %, já calculada. Sem ela o badge some. */
  delta?: number | null;
  deltaHint?: string;
  goal?: number;
  goalLabel?: string;
  className?: string;
}

function ChartBar({ title, description, data, seriesLabel, delta, deltaHint, goal, goalLabel, className }: ChartBarProps) {
  const chartConfig = {
    value: { label: seriesLabel, color: "var(--chart-1)" },
  } satisfies ChartConfig;
  const up = (delta ?? 0) >= 0;

  return (
    <Card className={cn("w-full", className)}>
      <CardHeader className="p-5 md:p-6">
        <CardTitle className="flex flex-wrap items-center gap-2 text-[15px] tracking-tight">
          {title}
          {delta != null && Number.isFinite(delta) && (
            <span
              title={deltaHint}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold tnum [&>svg]:size-3",
                up ? "bg-ok-bg text-ok" : "bg-crit-bg text-crit",
              )}
            >
              {up ? <TrendingUpIcon aria-hidden="true" /> : <TrendingDownIcon aria-hidden="true" />}
              {up ? "+" : ""}
              {delta.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}%
            </span>
          )}
        </CardTitle>
        {description && <CardDescription className="text-[12.5px]">{description}</CardDescription>}
      </CardHeader>
      <CardContent className="px-3 pb-4 md:px-5">
        <ChartContainer config={chartConfig} className="aspect-auto h-[200px] w-full">
          <BarChart accessibilityLayer data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--chart-grid, var(--line))" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={14} />
            {/* Eixo oculto: a ReferenceLine da meta precisa de um eixo Y para existir. */}
            <YAxis hide domain={[0, (max: number) => Math.max(max, goal ?? 0)]} />
            {goal != null && (
              <ReferenceLine
                y={goal}
                ifOverflow="extendDomain"
                stroke="var(--warn)"
                strokeDasharray="4 4"
                label={{ value: goalLabel ?? `meta ${goal}`, position: "insideTopRight", fill: "var(--fg-3)", fontSize: 10 }}
              />
            )}
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  indicator="dot"
                  className="min-w-40 gap-2.5"
                  labelFormatter={(_, payload) => (
                    <div className="mb-0.5 flex flex-col gap-0.5 border-b border-border/50 pb-2">
                      <span className="text-xs font-medium">{(payload?.[0]?.payload as DailyBarPoint | undefined)?.tooltip}</span>
                    </div>
                  )}
                  formatter={(value) => (
                    <div className="flex w-full items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <div className="h-2.5 w-2.5 shrink-0 rounded-[3px] bg-chart-1" />
                        <span className="text-muted-foreground">{seriesLabel}</span>
                      </div>
                      <span className="font-semibold text-foreground">{Number(value).toLocaleString("pt-BR")}</span>
                    </div>
                  )}
                />
              }
            />
            <Bar dataKey="value" fill="var(--color-value)" radius={4} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

export default ChartBar;
