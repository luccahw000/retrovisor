"use client";

// 21st.dev · Theme Toggle (@ayushmxxn/theme-toggle), da biblioteca do Lucca no Notion.
// Adaptado: lê e troca a classe .dark do <html> (mesmo toggleTheme do ⌘K) e vira <button> acessível.

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
  onToggle: () => void;
}

export function ThemeToggle({ className, onToggle }: ThemeToggleProps) {
  const [isDark, setIsDark] = useState(false);

  // O tema também muda pelo ⌘K: observa a classe do <html>.
  useEffect(() => {
    const el = document.documentElement;
    const read = () => setIsDark(el.classList.contains("dark"));
    read();
    const obs = new MutationObserver(read);
    obs.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? "Usar tema claro" : "Usar tema escuro"}
      className={cn(
        "flex h-8 w-16 shrink-0 cursor-pointer rounded-full p-1 transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        isDark ? "border border-zinc-800 bg-zinc-950" : "border border-zinc-200 bg-white",
        className,
      )}
    >
      <span className="flex w-full items-center justify-between">
        <span
          className={cn(
            "flex size-6 items-center justify-center rounded-full transition-transform duration-300",
            isDark ? "translate-x-0 bg-zinc-800" : "translate-x-8 bg-gray-200",
          )}
        >
          {isDark ? <Moon className="size-4 text-white" strokeWidth={1.5} /> : <Sun className="size-4 text-gray-700" strokeWidth={1.5} />}
        </span>
        <span
          className={cn(
            "flex size-6 items-center justify-center rounded-full transition-transform duration-300",
            isDark ? "bg-transparent" : "-translate-x-8",
          )}
        >
          {isDark ? <Sun className="size-4 text-gray-500" strokeWidth={1.5} /> : <Moon className="size-4 text-black" strokeWidth={1.5} />}
        </span>
      </span>
    </button>
  );
}

export default ThemeToggle;
