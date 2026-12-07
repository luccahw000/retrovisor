"use client";

// Adaptado do "Animated AI Chat" do 21st, no layout de assistente (ref. "como eu quero"):
// boas-vindas centralizadas com atalhos, conversa no meio e a caixa de pergunta embaixo
// com o modelo e os atalhos. Envio real via `onSend`, comandos "/" com teclado.

import * as React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUp, Command, LoaderIcon, Search, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

function useAutoResizeTextarea({ minHeight, maxHeight }: { minHeight: number; maxHeight?: number }) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const adjustHeight = useCallback(
    (reset?: boolean) => {
      const t = textareaRef.current;
      if (!t) return;
      t.style.height = `${minHeight}px`;
      if (reset) return;
      t.style.height = `${Math.max(minHeight, Math.min(t.scrollHeight, maxHeight ?? Number.POSITIVE_INFINITY))}px`;
    },
    [minHeight, maxHeight],
  );
  useEffect(() => {
    if (textareaRef.current) textareaRef.current.style.height = `${minHeight}px`;
  }, [minHeight]);
  return { textareaRef, adjustHeight };
}

export interface CommandSuggestion {
  icon: React.ReactNode;
  label: string;
  description: string;
  prefix: string;
  /** Pergunta enviada quando o comando é usado sozinho. */
  prompt: string;
}

type Msg = { role: "user" | "assistant"; text: string; error?: boolean };

export interface AnimatedAIChatProps {
  onSend: (question: string) => Promise<string>;
  commands?: CommandSuggestion[];
  placeholder?: string;
  assistantName?: string;
  /** Boas-vindas mostradas antes da primeira pergunta. */
  greeting?: { title: string; subtitle: string; hint?: string };
  modelLabel?: string;
  className?: string;
}

export function AnimatedAIChat({
  onSend,
  commands = [],
  placeholder = "Pergunte qualquer coisa…",
  assistantName = "IA",
  greeting,
  modelLabel,
  className,
}: AnimatedAIChatProps) {
  const [value, setValue] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [active, setActive] = useState(-1);
  const [palette, setPalette] = useState(false);
  const { textareaRef, adjustHeight } = useAutoResizeTextarea({ minHeight: 44, maxHeight: 140 });
  const paletteRef = useRef<HTMLDivElement>(null);
  const paletteBtn = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (value.startsWith("/") && !value.includes(" ")) {
      setPalette(true);
      setActive(commands.findIndex((c) => c.prefix.startsWith(value)));
    } else if (value) setPalette(false);
  }, [value, commands]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (paletteRef.current && !paletteRef.current.contains(t) && !paletteBtn.current?.contains(t)) setPalette(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, isTyping]);

  async function send(raw: string) {
    let q = raw.trim();
    if (!q || isTyping) return;
    const cmd = commands.find((c) => q === c.prefix || q.startsWith(c.prefix + " "));
    if (cmd) q = q === cmd.prefix ? cmd.prompt : `${cmd.prompt} ${q.slice(cmd.prefix.length).trim()}`;
    setMessages((m) => [...m, { role: "user", text: cmd && raw.trim() === cmd.prefix ? cmd.label : raw.trim() }]);
    setValue("");
    setPalette(false);
    adjustHeight(true);
    setIsTyping(true);
    try {
      const answer = await onSend(q);
      setMessages((m) => [...m, { role: "assistant", text: answer }]);
    } catch (e) {
      setMessages((m) => [...m, { role: "assistant", text: e instanceof Error ? e.message : "Algo deu errado.", error: true }]);
    } finally {
      setIsTyping(false);
    }
  }

  const pick = (i: number) => commands[i] && send(commands[i].prefix);

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (palette && commands.length) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setActive((p) => (p < commands.length - 1 ? p + 1 : 0));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setActive((p) => (p > 0 ? p - 1 : commands.length - 1));
        return;
      }
      if ((e.key === "Enter" || e.key === "Tab") && active >= 0) {
        e.preventDefault();
        pick(active);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setPalette(false);
        return;
      }
    }
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send(value);
    }
  };

  const empty = messages.length === 0 && !isTyping;

  return (
    <div className={cn("flex min-h-0 flex-col", className)}>
      {/* Meio: boas-vindas ou conversa */}
      <div ref={listRef} className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <AnimatePresence mode="wait" initial={false}>
          {empty ? (
            <motion.div
              key="welcome"
              className="m-auto flex max-w-sm flex-col items-center px-2 py-6 text-center"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <span className="grid size-12 place-items-center rounded-2xl border border-line bg-surface-2/80 shadow-[inset_0_1px_0_var(--glass-hi)]">
                <Sparkles className="size-5 text-fg" />
              </span>
              {greeting && (
                <>
                  <p className="text-fg-3 mt-4 text-[15px] font-medium">{greeting.title}</p>
                  <p className="mt-0.5 text-[16px] font-semibold tracking-tight">{greeting.subtitle}</p>
                  {greeting.hint && <p className="text-fg-3 mt-2 text-[12.5px] leading-relaxed">{greeting.hint}</p>}
                </>
              )}
              {commands.length > 0 && (
                <div className="mt-5 flex flex-wrap justify-center gap-1.5">
                  {commands.map((c, i) => (
                    <motion.button
                      type="button"
                      key={c.prefix}
                      onClick={() => pick(i)}
                      className="flex items-center gap-1.5 rounded-lg bg-surface-2/80 px-2.5 py-1.5 text-[11.5px] font-medium text-fg-2 transition-colors hover:bg-surface-2 hover:text-fg"
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.05 + i * 0.04 }}
                    >
                      {c.icon}
                      {c.label}
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          ) : (
            <motion.div key="thread" className="flex flex-col gap-2 py-1" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={cn(
                    "max-w-[92%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-relaxed",
                    m.role === "user"
                      ? "self-end rounded-br-md bg-fg text-surface"
                      : m.error
                        ? "self-start rounded-bl-md bg-crit-bg text-crit"
                        : "self-start rounded-bl-md bg-surface-2/80",
                  )}
                >
                  <RichText text={m.text} />
                </motion.div>
              ))}
              {isTyping && (
                <div className="text-fg-3 flex items-center gap-2 self-start px-1 text-[12px]">
                  {assistantName} pensando
                  <TypingDots />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Caixa de pergunta */}
      <div className="relative mt-3 overflow-visible rounded-2xl border border-line bg-surface-2/50 transition-colors focus-within:border-accent/60">
        <AnimatePresence>
          {palette && commands.length > 0 && (
            <motion.div
              ref={paletteRef}
              role="listbox"
              className="glass absolute inset-x-2 bottom-full z-50 mb-2 overflow-hidden rounded-xl border py-1"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 5 }}
              transition={{ duration: 0.15 }}
            >
              {commands.map((c, i) => (
                <button
                  type="button"
                  key={c.prefix}
                  role="option"
                  aria-selected={active === i}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(i)}
                  className={cn("flex w-full items-center gap-2 px-3 py-2 text-left text-[12.5px]", active === i ? "bg-surface-2 text-fg" : "text-fg-2")}
                >
                  <span className="text-fg-3 grid size-5 place-items-center">{c.icon}</span>
                  <span className="font-medium">{c.label}</span>
                  <span className="text-fg-3 ml-auto truncate text-[11px]">{c.description}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-start gap-2 px-3 pt-2.5">
          <Search className="text-fg-3 mt-[3px] size-4 shrink-0" />
          <label htmlFor="ai-chat-input" className="sr-only">
            {placeholder}
          </label>
          <textarea
            id="ai-chat-input"
            ref={textareaRef}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              adjustHeight();
            }}
            onKeyDown={onKey}
            placeholder={placeholder}
            rows={1}
            className="block w-full resize-none overflow-hidden bg-transparent text-[13px] leading-5 outline-none placeholder:text-fg-3 focus-visible:outline-none"
          />
        </div>
        <div className="mt-1 flex items-center justify-between gap-2 rounded-b-2xl border-t border-line bg-surface-2/60 px-2 py-1.5">
          {modelLabel ? (
            <span className="rounded-lg border border-line bg-surface/60 px-2 py-1 text-[11px] font-medium text-fg-2">{modelLabel}</span>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-1">
            {commands.length > 0 && (
              <button
                ref={paletteBtn}
                type="button"
                onClick={() => setPalette((p) => !p)}
                className={cn("flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11.5px] font-medium text-fg-2 hover:text-fg", palette && "text-fg")}
              >
                <Command className="size-3.5" />
                Atalhos
              </button>
            )}
            <motion.button
              type="button"
              onClick={() => send(value)}
              whileTap={{ scale: 0.94 }}
              disabled={isTyping || !value.trim()}
              aria-label="Enviar"
              className={cn(
                "grid size-7 place-items-center rounded-lg transition-colors",
                value.trim() && !isTyping ? "bg-fg text-surface" : "bg-surface-2 text-fg-3",
              )}
            >
              {isTyping ? <LoaderIcon className="size-3.5 animate-spin" /> : <ArrowUp className="size-3.5" />}
            </motion.button>
          </div>
        </div>
      </div>
    </div>
  );
}

/** O modelo responde em markdown leve: só o **negrito** vira <strong>. */
function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={i} className="font-semibold">
            {part.slice(2, -2)}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}

function TypingDots() {
  return (
    <span className="flex items-center">
      {[1, 2, 3].map((dot) => (
        <motion.span
          key={dot}
          className="mx-0.5 size-1.5 rounded-full bg-accent"
          animate={{ opacity: [0.3, 0.9, 0.3], scale: [0.85, 1.1, 0.85] }}
          transition={{ duration: 1.2, repeat: Infinity, delay: dot * 0.15, ease: "easeInOut" }}
        />
      ))}
    </span>
  );
}
