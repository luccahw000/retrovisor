"use client";

// Adaptado do "Composer Input" do 21st. No HQ a barra só tem o que funciona:
// formatação em markdown aplicada na seleção do textarea e limpar.
// Anexo, voz, imagem e IA saíram porque a API das aprovações só recebe texto.

import * as React from "react";
import { motion } from "framer-motion";
import { Bold, Italic, List, ListOrdered, Quote, Code, Link, Trash2, CornerDownLeft, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

export interface ComposerInputProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  value: string;
  onChange: (value: string) => void;
  /** Sem onSend, o botão de enviar some (o texto é usado por outro botão). */
  onSend?: (message: string) => void;
  sendLabel?: string;
  placeholder?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  textareaId?: string;
}

type Fmt = { icon: LucideIcon; tooltip: string; wrap?: [string, string]; prefix?: string };

const TOOLBAR: Fmt[] = [
  { icon: Bold, tooltip: "Negrito", wrap: ["**", "**"] },
  { icon: Italic, tooltip: "Itálico", wrap: ["_", "_"] },
  { icon: List, tooltip: "Lista", prefix: "- " },
  { icon: ListOrdered, tooltip: "Lista numerada", prefix: "1. " },
  { icon: Quote, tooltip: "Citação", prefix: "> " },
  { icon: Code, tooltip: "Código", wrap: ["`", "`"] },
  { icon: Link, tooltip: "Link", wrap: ["[", "](url)"] },
];

const ComposerInput = React.forwardRef<HTMLDivElement, ComposerInputProps>(
  (
    { className, value, onChange, onSend, sendLabel = "Enviar", placeholder = "Escreva…", disabled, autoFocus, textareaId, ...props },
    ref,
  ) => {
    const ta = React.useRef<HTMLTextAreaElement>(null);

    function apply(f: Fmt) {
      const el = ta.current;
      if (!el) return;
      const { selectionStart: a, selectionEnd: b } = el;
      let next: string;
      let caret: [number, number];
      if (f.wrap) {
        const [l, r] = f.wrap;
        next = value.slice(0, a) + l + value.slice(a, b) + r + value.slice(b);
        caret = [a + l.length, b + l.length];
      } else {
        const lineStart = value.lastIndexOf("\n", a - 1) + 1;
        next = value.slice(0, lineStart) + f.prefix + value.slice(lineStart);
        caret = [a + f.prefix!.length, b + f.prefix!.length];
      }
      onChange(next);
      requestAnimationFrame(() => {
        el.focus();
        el.setSelectionRange(...caret);
      });
    }

    function send() {
      if (onSend && value.trim()) onSend(value);
    }

    return (
      <TooltipProvider delayDuration={300}>
        <div
          ref={ref}
          className={cn(
            "flex w-full flex-col rounded-2xl border bg-card text-card-foreground transition-colors focus-within:border-accent/60",
            className,
          )}
          {...props}
        >
          <div className="flex items-center justify-between border-b p-1.5">
            <div className="flex flex-wrap items-center gap-0.5">
              {TOOLBAR.map((item) => (
                <Tooltip key={item.tooltip}>
                  <TooltipTrigger asChild>
                    <Button type="button" variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={() => apply(item)} disabled={disabled} aria-label={item.tooltip}>
                      <item.icon className="h-4 w-4" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p className="text-xs">{item.tooltip}</p>
                  </TooltipContent>
                </Tooltip>
              ))}
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-lg text-destructive"
                  onClick={() => onChange("")}
                  disabled={disabled || !value}
                  aria-label="Limpar"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p className="text-xs">Limpar</p>
              </TooltipContent>
            </Tooltip>
          </div>

          <div className="flex-grow p-1.5">
            <Textarea
              ref={ta}
              id={textareaId}
              value={value}
              autoFocus={autoFocus}
              disabled={disabled}
              onChange={(e) => onChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault();
                  send();
                }
              }}
              placeholder={placeholder}
              className="min-h-[84px] w-full resize-none border-0 bg-transparent p-2 text-[13px] focus-visible:ring-0 focus-visible:ring-offset-0"
            />
          </div>

          {onSend && (
            <div className="flex items-center justify-between border-t p-2">
              <span className="text-[11px] text-muted-foreground">Ctrl + Enter envia</span>
              <motion.div whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}>
                <Button type="button" onClick={send} size="sm" className="rounded-full" disabled={disabled || !value.trim()}>
                  {sendLabel}
                  <CornerDownLeft className="ml-2 h-4 w-4" />
                </Button>
              </motion.div>
            </div>
          )}
        </div>
      </TooltipProvider>
    );
  },
);

ComposerInput.displayName = "ComposerInput";

export { ComposerInput };
