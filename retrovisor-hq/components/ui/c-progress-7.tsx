// "Stacked Progress" do 21st (c-progress-7). No HQ as etapas entram por props,
// cada uma com nota opcional; "text-success" virou o token ok do tema.

import { Progress } from "@/components/ui/progress";
import { CircleCheckIcon, CircleIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type SetupStep = { label: string; completed: boolean; note?: string; icon?: React.ReactNode };

export default function Pattern({ title, steps, className }: { title: string; steps: SetupStep[]; className?: string }) {
  const completedSteps = steps.filter((s) => s.completed).length;
  const progressValue = steps.length ? (completedSteps / steps.length) * 100 : 0;

  return (
    <div className={cn("w-full space-y-4", className)}>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-xs text-muted-foreground tnum">
          {completedSteps} de {steps.length}
        </span>
      </div>
      <Progress value={progressValue} className="h-2" aria-label={`${title}: ${completedSteps} de ${steps.length}`} />
      <div className="flex flex-col gap-2.5">
        {steps.map((step) => (
          <div key={step.label} className="flex items-center gap-2 text-sm">
            {step.completed ? (
              <CircleCheckIcon className="size-4 shrink-0 text-ok" aria-hidden="true" />
            ) : (
              <CircleIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            )}
            {step.icon && <span className="text-fg-3 [&>svg]:size-3.5">{step.icon}</span>}
            <span className={cn("min-w-0 flex-1", step.completed ? "text-foreground" : "text-muted-foreground")}>{step.label}</span>
            {step.note && <span className="shrink-0 text-[11.5px] text-muted-foreground">{step.note}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
