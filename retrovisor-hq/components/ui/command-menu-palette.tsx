"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Command as CommandPrimitive } from "cmdk";
import { Search } from "lucide-react";

/* Layro System · CommandMenu (21st). No HQ: textos em PT-BR e item selecionado
   em bg-muted (no HQ "accent" é o azul de destaque, não um cinza de hover). */

const SQUIRCLE = "[corner-shape:squircle]";

const LAYER = {
  popover: 60,
  dialog: 70,
  toast: 80,
} as const;

/** Abre com ⌘K (Mac) ou Ctrl+K. Devolve [open, setOpen]. */
export function useCommandShortcut(key = "k") {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === key && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [key]);
  return [open, setOpen] as const;
}

export const Command = React.forwardRef<React.ElementRef<typeof CommandPrimitive>, React.ComponentPropsWithoutRef<typeof CommandPrimitive>>(
  function Command({ className, ...props }, ref) {
    return <CommandPrimitive ref={ref} className={cn("flex w-full flex-col overflow-hidden text-popover-foreground", className)} {...props} />;
  },
);

export function CommandInput({ className, ...props }: React.ComponentPropsWithoutRef<typeof CommandPrimitive.Input>) {
  return (
    <div className="flex items-center gap-2.5 border-b border-border px-3.5">
      <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      <CommandPrimitive.Input
        className={cn("h-12 w-full bg-transparent text-[14px] outline-none placeholder:text-muted-foreground focus-visible:outline-none", className)}
        {...props}
      />
    </div>
  );
}

export function CommandList({ className, ...props }: React.ComponentPropsWithoutRef<typeof CommandPrimitive.List>) {
  /* O cmdk embrulha os grupos num div sem role; marcar como presentation mantém
     a cadeia listbox → group → option. Os separadores ficam só visuais. */
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    ref.current?.querySelector("[cmdk-list-sizer]")?.setAttribute("role", "presentation");
    ref.current?.querySelectorAll("[cmdk-separator]").forEach((el) => el.setAttribute("role", "none"));
  });
  return <CommandPrimitive.List ref={ref} className={cn("max-h-[min(380px,60dvh)] overflow-y-auto overscroll-contain p-1.5", className)} {...props} />;
}

export function CommandEmpty({ className, ...props }: React.ComponentPropsWithoutRef<typeof CommandPrimitive.Empty>) {
  return <CommandPrimitive.Empty className={cn("px-3 py-8 text-center text-[13px] text-muted-foreground", className)} {...props} />;
}

export function CommandGroup({ className, ...props }: React.ComponentPropsWithoutRef<typeof CommandPrimitive.Group>) {
  return (
    <CommandPrimitive.Group
      className={cn(
        "py-1 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-1.5 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:tracking-[0.08em] [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group-heading]]:uppercase",
        className,
      )}
      {...props}
    />
  );
}

export function CommandSeparator({ className, ...props }: React.ComponentPropsWithoutRef<typeof CommandPrimitive.Separator>) {
  return <CommandPrimitive.Separator className={cn("-mx-1.5 my-1 h-px bg-border", className)} {...props} />;
}

export interface CommandItemProps extends React.ComponentPropsWithoutRef<typeof CommandPrimitive.Item> {
  icon?: React.ReactNode;
  /** Só exibição: "⌘N", "G M". */
  shortcut?: string;
  /** Segunda linha embaixo do rótulo. */
  hint?: React.ReactNode;
}

export function CommandItem({ className, icon, shortcut, hint, children, ...props }: CommandItemProps) {
  return (
    <CommandPrimitive.Item
      className={cn(
        "flex cursor-pointer items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-[13px] outline-none select-none",
        "data-[selected=true]:bg-muted data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
        "[&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
        className,
      )}
      {...props}
    >
      {icon}
      <span className="grid min-w-0 flex-1">
        <span className="truncate">{children}</span>
        {hint && <span className="truncate text-[11.5px] text-muted-foreground">{hint}</span>}
      </span>
      {shortcut && (
        <span className="flex gap-1">
          {shortcut.split(" ").map((k, i) => (
            <kbd key={i} className="grid h-5 min-w-5 place-items-center rounded-[5px] bg-muted px-1 font-sans text-[10.5px] text-foreground/70">
              {k}
            </kbd>
          ))}
        </span>
      )}
    </CommandPrimitive.Item>
  );
}

export interface CommandMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  placeholder?: string;
  emptyText?: string;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function CommandMenu({
  open,
  onOpenChange,
  placeholder = "Buscar ou ir para…",
  emptyText = "Nada encontrado.",
  footer,
  children,
}: CommandMenuProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay style={{ zIndex: LAYER.dialog }} className="fixed inset-0 bg-black/30 dark:bg-black/60" />
        <DialogPrimitive.Content
          style={{ zIndex: LAYER.dialog }}
          aria-describedby={undefined}
          className={cn(
            "fixed top-[12dvh] left-1/2 w-[calc(100vw-24px)] max-w-[560px] -translate-x-1/2 overflow-hidden rounded-[16px] bg-popover shadow-2xl ring-1 ring-border outline-none",
            SQUIRCLE,
          )}
        >
          <DialogPrimitive.Title className="sr-only">Menu de comandos</DialogPrimitive.Title>
          <Command loop>
            <CommandInput placeholder={placeholder} />
            <CommandList>
              <CommandEmpty>{emptyText}</CommandEmpty>
              {children}
            </CommandList>
            <div className="flex items-center gap-3 border-t border-border px-3.5 py-2 text-[11.5px] text-muted-foreground">
              {footer ?? (
                <>
                  <span>
                    <kbd className="font-sans">↑↓</kbd> navegar
                  </span>
                  <span>
                    <kbd className="font-sans">↵</kbd> abrir
                  </span>
                  <span>
                    <kbd className="font-sans">esc</kbd> fechar
                  </span>
                </>
              )}
            </div>
          </Command>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export { CommandMenu as Component };
