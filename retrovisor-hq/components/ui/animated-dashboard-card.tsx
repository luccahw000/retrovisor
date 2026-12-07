"use client";

// "Animated Dashboard Card" do 21st. No HQ:
// - textos, valores e as duas partes entram por props (sem "$" fixo);
// - os anéis de pontos viram dado: o anel de fora acende na fração da parte A,
//   o de dentro na fração da parte B; o resto fica apagado;
// - cores pelos tokens (accent e ok) e largura fluida no lugar do w-[28rem].

import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "framer-motion";

type Part = { label: string; value: number; note?: string };

interface KpiDotsCardProps {
  title?: string;
  totalLabel?: string;
  a: Part;
  b: Part;
  format?: (n: number) => string;
  outerDotsCount?: number;
  innerDotsCount?: number;
  enableAnimations?: boolean;
  actionLabel?: string;
  actionHref?: string;
  className?: string;
}

const COLOR_A = "var(--accent)";
const COLOR_B = "var(--ok)";

function dots(count: number, radius: number, cx: number, cy: number) {
  return Array.from({ length: count }, (_, i) => {
    // Começa no topo (−90°) e anda no sentido horário.
    const angle = (i / count) * 2 * Math.PI - Math.PI / 2;
    return {
      x: Math.round((cx + radius * Math.cos(angle)) * 1000) / 1000,
      y: Math.round((cy + radius * Math.sin(angle)) * 1000) / 1000,
    };
  });
}

const dotVariants: Variants = {
  hidden: { opacity: 0, scale: 0 },
  visible: (i: number) => ({ opacity: 1, scale: 1, transition: { delay: i * 0.012, duration: 0.4, ease: "easeOut" } }),
};

export function BonusesIncentivesCard({
  title,
  totalLabel = "TOTAL",
  a,
  b,
  format = (n) => n.toLocaleString("pt-BR"),
  outerDotsCount = 48,
  innerDotsCount = 36,
  enableAnimations = true,
  actionLabel,
  actionHref,
  className,
}: KpiDotsCardProps) {
  const reduce = useReducedMotion();
  const animate = enableAnimations && !reduce;
  const total = a.value + b.value;
  const litA = total ? Math.round((a.value / total) * outerDotsCount) : 0;
  const litB = total ? Math.round((b.value / total) * innerDotsCount) : 0;
  const outer = dots(outerDotsCount, 185, 203, 200);
  const inner = dots(innerDotsCount, 150, 203, 200);
  const share = (v: number) => (total ? `${Math.round((v / total) * 100)}% do total` : "—");

  const fade = (delay: number) =>
    animate ? { initial: { opacity: 0, y: 10 }, animate: { opacity: 1, y: 0 }, transition: { delay } } : {};

  return (
    <motion.div
      className={`w-full overflow-hidden glass rounded-[var(--radius-card)] border ${className ?? ""}`}
      initial={animate ? { opacity: 0, y: 16, scale: 0.97 } : false}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
    >
      {title && <p className="px-5 pt-5 text-[15px] font-semibold tracking-tight md:px-6 md:pt-6">{title}</p>}
      <div className="relative px-4 pt-4">
        <div className="relative mx-auto aspect-square w-full max-w-[340px]">
          <svg className="h-full w-full" viewBox="0 0 406 400" aria-hidden="true">
            {outer.map((d, i) => (
              <motion.circle
                key={`o-${i}`}
                cx={d.x}
                cy={d.y}
                r="9"
                fill={i < litA ? COLOR_A : "var(--line)"}
                custom={i}
                variants={animate ? dotVariants : undefined}
                initial={animate ? "hidden" : false}
                animate="visible"
              />
            ))}
            {inner.map((d, i) => (
              <motion.circle
                key={`i-${i}`}
                cx={d.x}
                cy={d.y}
                r="9"
                fill={i < litB ? COLOR_B : "var(--line)"}
                custom={i + outerDotsCount * 0.5}
                variants={animate ? dotVariants : undefined}
                initial={animate ? "hidden" : false}
                animate="visible"
              />
            ))}
          </svg>

          <div className="pointer-events-none absolute inset-x-0 top-[24%] z-20 text-center">
            <motion.div className="text-fg-3 mb-1 text-[12px] font-medium tracking-[0.14em]" {...fade(0.3)}>
              {totalLabel}
            </motion.div>
            <motion.div
              className="text-[44px] font-bold leading-none text-foreground tnum"
              initial={animate ? { opacity: 0, y: 16, scale: 0.85, filter: "blur(4px)" } : false}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              transition={{ delay: 0.5, type: "spring", stiffness: 300, damping: 28 }}
            >
              {format(total)}
            </motion.div>
          </div>
        </div>

        {/* Esmaece a metade de baixo dos anéis para o rodapé caber por cima. */}
        <div
          className="pointer-events-none absolute inset-0 z-[5]"
          style={{
            background:
              "linear-gradient(to bottom, transparent 0%, transparent 40%, color-mix(in srgb, var(--surface) 85%, transparent) 52%, var(--surface) 64%)",
          }}
        />

        <div className="absolute inset-x-0 bottom-0 z-10 px-5 pb-4 md:px-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            {[
              { p: a, color: COLOR_A, d: 0.5 },
              { p: b, color: COLOR_B, d: 0.8 },
            ].map(({ p, color, d }) => (
              <div key={p.label} className="flex flex-col gap-1.5">
                <motion.div className="flex items-center gap-2" {...fade(d)}>
                  <span className="h-4 w-0.5 rounded-full" style={{ backgroundColor: color }} />
                  <span className="text-[12.5px] font-medium text-muted-foreground">{p.label}</span>
                </motion.div>
                <motion.div className="text-[20px] font-bold text-foreground tnum" {...fade(d + 0.1)}>
                  {format(p.value)}
                </motion.div>
                <motion.div className="text-[11.5px] font-medium" style={{ color }} {...fade(d + 0.2)}>
                  {p.note ?? share(p.value)}
                </motion.div>
              </div>
            ))}
          </div>
          {actionLabel && actionHref && (
            <motion.div {...fade(1.1)}>
              <Link
                href={actionHref}
                className="block w-full rounded-full border border-line px-4 py-2 text-center text-[12.5px] font-medium text-foreground transition-colors hover:bg-surface-2"
              >
                {actionLabel}
              </Link>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export { BonusesIncentivesCard as KpiDotsCard };
