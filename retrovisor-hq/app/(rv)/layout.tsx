import { Shell } from "@/components/rv/shell";
import { listarAulas, resumir } from "@/lib/aulas";
import { Toaster } from "sonner";

export const dynamic = "force-dynamic";

export default async function RvLayout({ children }: { children: React.ReactNode }) {
  const aulas = await listarAulas();
  const pending = aulas.reduce((s, a) => s + resumir(a).pendentes + resumir(a).contestadas, 0);
  return (
    <Shell pending={pending}>
      {children}
      <Toaster position="bottom-right" offset={{ bottom: 96 }} mobileOffset={{ bottom: 96 }} toastOptions={{ className: "!rounded-2xl !border-line !bg-surface !text-fg" }} />
    </Shell>
  );
}
