"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Bell, CalendarDays, Car, Ellipsis, GraduationCap, House, Megaphone, Moon, ScanEye, Sun, Users, Wallet, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { NavBar } from "@/components/ui/tubelight-navbar";

export const NAV = [
  { href: "/", label: "Visão geral", short: "Início", icon: House, mobile: true, match: [] as string[] },
  { href: "/alunos", label: "Alunos", short: "Alunos", icon: Users, mobile: true, match: [] },
  { href: "/agenda", label: "Agenda", short: "Agenda", icon: CalendarDays, mobile: true, match: [] },
  { href: "/financeiro", label: "Financeiro", short: "Financeiro", icon: Wallet, mobile: true, match: [] },
  { href: "/frota", label: "Frota", short: "Frota", icon: Car, mobile: false, match: [] },
  { href: "/teorico", label: "Teórico", short: "Teórico", icon: GraduationCap, mobile: false, match: [] },
  { href: "/captacao", label: "Captação", short: "Captação", icon: Megaphone, mobile: false, match: [] },
  { href: "/ensino", label: "Retrovisor", short: "Retrovisor", icon: ScanEye, mobile: false, match: ["/aulas", "/revisao", "/relatorios"] },
];

function isActive(path: string, n: (typeof NAV)[number]) {
  if (n.href === "/") return path === "/";
  return path.startsWith(n.href) || n.match.some((m) => path.startsWith(m));
}

function toggleTheme() {
  const next = !document.documentElement.classList.contains("dark");
  document.documentElement.classList.toggle("dark", next);
  try {
    localStorage.setItem("rv-theme", next ? "dark" : "light");
  } catch {}
}

function ThemeToggle() {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const el = document.documentElement;
    const read = () => setDark(el.classList.contains("dark"));
    read();
    const obs = new MutationObserver(read);
    obs.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);
  return (
    <button onClick={toggleTheme} aria-label={dark ? "Usar tema claro" : "Usar tema escuro"} className="grid size-10 place-items-center rounded-full border border-line bg-surface text-fg-2 transition-colors hover:text-fg">
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}

export function Shell({ children, pending }: { children: React.ReactNode; pending: number }) {
  const path = usePathname();
  const [more, setMore] = useState(false);
  useEffect(() => setMore(false), [path]);
  const ativo = NAV.find((n) => isActive(path, n));

  return (
    <div className="mx-auto min-h-dvh max-w-[1440px] pb-[calc(84px+env(safe-area-inset-bottom))] md:pb-10">
      <header className="sticky top-0 z-30 isolate hidden items-center gap-6 px-8 py-5 md:flex">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -bottom-6 -z-10 bg-bg/60 backdrop-blur-xl [mask-image:linear-gradient(to_bottom,black_45%,transparent)]" />
        <Link href="/" className="flex items-center gap-2.5">
          <img src="/icon.svg" alt="" className="size-8 rounded-[10px]" />
          <span className="text-[15px] font-semibold tracking-tight">Retrovisor</span>
        </Link>
        <nav className="mx-auto">
          <NavBar
            floating={false}
            active={ativo?.label}
            itemClassName="px-3 py-1.5 text-[13px] font-medium lg:px-3.5"
            items={NAV.map((n) => ({ name: n.label, url: n.href, icon: n.icon, badge: n.href === "/ensino" ? pending : undefined }))}
          />
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/revisao" aria-label={`${pending} ocorrências em revisão`} className="relative grid size-10 place-items-center rounded-full border border-line bg-surface text-fg-2 hover:text-fg">
            <Bell className="size-4" />
            {pending > 0 && <span className="absolute right-2.5 top-2.5 size-2 rounded-full bg-crit" />}
          </Link>
          <ThemeToggle />
          <div className="ml-2 flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-full bg-[#f5b700] text-[13px] font-bold text-black">AE</span>
            <div className="hidden leading-tight xl:block">
              <p className="text-[13px] font-semibold">Autoescola Modelo</p>
              <p className="text-fg-3 text-[11px]">Demonstração</p>
            </div>
          </div>
        </div>
      </header>

      <header className="sticky top-0 z-30 isolate flex items-center justify-between px-4 pb-3 pt-[max(12px,env(safe-area-inset-top))] md:hidden">
        <Link href="/" className="flex items-center gap-2">
          <img src="/icon.svg" alt="" className="size-7 rounded-lg" />
          <span className="text-[15px] font-semibold tracking-tight">Retrovisor</span>
        </Link>
        <ThemeToggle />
      </header>

      <main className="px-4 md:px-8">{children}</main>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        <div className="grid grid-cols-5">
          {NAV.filter((n) => n.mobile).map((n) => (
            <Link key={n.href} href={n.href} className={cn("relative flex flex-col items-center gap-1 py-2.5 text-[10.5px] font-medium", isActive(path, n) ? "text-fg" : "text-fg-3")}>
              <n.icon className="size-5" strokeWidth={isActive(path, n) ? 2.2 : 1.8} />
              {n.short}
            </Link>
          ))}
          <button onClick={() => setMore(true)} className="relative flex flex-col items-center gap-1 py-2.5 text-[10.5px] font-medium text-fg-3">
            <Ellipsis className="size-5" />
            Mais
            {pending > 0 && <span className="absolute right-[24%] top-1.5 size-2 rounded-full bg-crit" />}
          </button>
        </div>
      </nav>

      {more && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-label="Mais áreas">
          <button className="absolute inset-0 bg-black/30" aria-label="Fechar" onClick={() => setMore(false)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-[26px] bg-surface p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-semibold">Mais áreas</p>
              <button onClick={() => setMore(false)} aria-label="Fechar" className="grid size-9 place-items-center rounded-full bg-surface-2"><X className="size-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {NAV.filter((n) => !n.mobile).map((n) => (
                <Link key={n.href} href={n.href} className="flex items-center gap-2.5 rounded-2xl bg-surface-2 px-3 py-3 text-[13px] font-medium">
                  <n.icon className="size-4 text-fg-2" />
                  {n.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
