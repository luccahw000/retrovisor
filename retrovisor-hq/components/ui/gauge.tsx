import { cn } from '@/lib/utils'
import type { CSSProperties, SVGProps } from 'react'

// Gauge do 21st. No HQ as cores nomeadas usam os tokens do tema
// (danger = --crit, warning = --warn, info = --accent, success = --ok),
// então o anel acompanha o claro/escuro. O xmlns da colagem foi corrigido.

export interface GaugeProps extends Omit<SVGProps<SVGSVGElement>, 'className'> {
  value: number
  size?: number | string
  gapPercent?: number
  strokeWidth?: number
  equal?: boolean
  showValue?: boolean

  primary?: 'danger' | 'warning' | 'success' | 'info' | string | { [key: number]: string }
  secondary?: 'danger' | 'warning' | 'success' | 'info' | string | { [key: number]: string }

  transition?: {
    length?: number
    step?: number
    delay?: number
  }

  className?:
    | string
    | {
        svgClassName?: string
        primaryClassName?: string
        secondaryClassName?: string
        textClassName?: string
      }
}

const PRIMARY: Record<string, string> = {
  danger: 'var(--crit)',
  warning: 'var(--warn)',
  info: 'var(--accent)',
  success: 'var(--ok)',
}

const SECONDARY: Record<string, string> = {
  danger: 'var(--crit-bg)',
  warning: 'var(--warn-bg)',
  info: 'var(--accent-2)',
  success: 'var(--ok-bg)',
}

/** Escolhe a cor pela faixa: { 0: 'danger', 40: 'warning', 70: 'success' }. */
function pickByThreshold(map: { [key: number]: string }, v: number, named: Record<string, string>) {
  const keys = Object.keys(map)
    .map(Number)
    .sort((a, b) => a - b)
  let out = ''
  for (let i = 0; i < keys.length; i++) {
    const cur = keys[i]
    const next = keys[i + 1]
    if (v >= cur && (v < next || next === undefined)) {
      out = map[cur] || ''
      break
    }
  }
  return named[out] ?? out
}

/**
 * Anel em SVG com cor, espessura e animação configuráveis.
 * @param value - valor em porcentagem (0–100).
 * @param gapPercent - folga entre o trecho cheio e o vazio. Padrão 5%.
 * @param equal - divide a folga igualmente entre os dois trechos.
 * @param showValue - mostra o número no centro.
 */
function Gauge({
  value,
  size = '100%',
  gapPercent = 5,
  strokeWidth = 10,
  equal = false,
  showValue = true,

  primary,
  secondary,

  transition = {
    length: 1000, // ms
    step: 200, // ms
    delay: 0, // ms
  },

  className,

  ...props
}: GaugeProps) {
  const strokePercent = Math.max(0, Math.min(100, value)) // %

  const circleSize = 100 // px
  const radius = circleSize / 2 - strokeWidth / 2
  const circumference = 2 * Math.PI * radius

  const percentToDegree = 360 / 100 // deg
  const percentToPx = circumference / 100 // px

  const offsetFactor = equal ? 0.5 : 0
  const offsetFactorSecondary = 1 - offsetFactor

  const primaryStrokeDasharray = () => {
    if (offsetFactor > 0 && strokePercent > 100 - gapPercent * 2 * offsetFactor) {
      const subtract = -strokePercent + 100
      return `${Math.max(strokePercent * percentToPx - subtract * percentToPx, 0)} ${circumference}`
    } else {
      const subtract = gapPercent * 2 * offsetFactor
      return `${Math.max(strokePercent * percentToPx - subtract * percentToPx, 0)} ${circumference}`
    }
  }

  const secondaryStrokeDasharray = () => {
    if (offsetFactorSecondary < 1 && strokePercent < gapPercent * 2 * offsetFactorSecondary) {
      const subtract = strokePercent
      return `${Math.max((100 - strokePercent) * percentToPx - subtract * percentToPx, 0)} ${circumference}`
    } else {
      const subtract = gapPercent * 2 * offsetFactorSecondary
      return `${Math.max((100 - strokePercent) * percentToPx - subtract * percentToPx, 0)} ${circumference}`
    }
  }

  const primaryTransform = () => {
    if (offsetFactor > 0 && strokePercent > 100 - gapPercent * 2 * offsetFactor) {
      const add = 0.5 * (-strokePercent + 100)
      return `rotate(${-90 + add * percentToDegree}deg)`
    } else {
      const add = gapPercent * offsetFactor
      return `rotate(${-90 + add * percentToDegree}deg)`
    }
  }

  const secondaryTransform = () => {
    if (offsetFactorSecondary < 1 && strokePercent < gapPercent * 2 * offsetFactorSecondary) {
      const subtract = 0.5 * strokePercent
      return `rotate(${360 - 90 - subtract * percentToDegree}deg) scaleY(-1)`
    } else {
      const subtract = gapPercent * offsetFactorSecondary
      return `rotate(${360 - 90 - subtract * percentToDegree}deg) scaleY(-1)`
    }
  }

  const primaryStroke = () => {
    if (!primary) {
      return strokePercent <= 25 ? PRIMARY.danger : strokePercent <= 50 ? PRIMARY.warning : strokePercent <= 75 ? PRIMARY.info : PRIMARY.success
    }
    if (typeof primary === 'string') return PRIMARY[primary] ?? primary
    return pickByThreshold(primary, strokePercent, PRIMARY)
  }

  const secondaryStroke = () => {
    if (!secondary) return 'var(--line)'
    if (typeof secondary === 'string') return SECONDARY[secondary] ?? secondary
    return pickByThreshold(secondary, 100 - strokePercent, SECONDARY)
  }

  const primaryOpacity = () => {
    if (offsetFactor > 0 && strokePercent < gapPercent * 2 * offsetFactor && strokePercent < gapPercent * 2 * offsetFactorSecondary) {
      return 0
    } else return 1
  }

  const secondaryOpacity = () => {
    if (
      (offsetFactor === 0 && strokePercent > 100 - gapPercent * 2) ||
      (offsetFactor > 0 &&
        strokePercent > 100 - gapPercent * 2 * offsetFactor &&
        strokePercent > 100 - gapPercent * 2 * offsetFactorSecondary)
    ) {
      return 0
    } else return 1
  }

  const circleStyles: CSSProperties = {
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    strokeDashoffset: 0,
    strokeWidth: strokeWidth,
    transition: `all ${transition?.length}ms ease ${transition?.delay}ms`,
    transformOrigin: '50% 50%',
    shapeRendering: 'geometricPrecision',
  }

  return (
    <svg
      xmlns='http://www.w3.org/2000/svg'
      viewBox={`0 0 ${circleSize} ${circleSize}`}
      shapeRendering='crispEdges'
      width={size}
      height={size}
      style={{ userSelect: 'none' }}
      fill='none'
      className={cn('', typeof className === 'string' ? className : className?.svgClassName)}
      {...props}
    >
      {/* secundário */}
      <circle
        cx={circleSize / 2}
        cy={circleSize / 2}
        r={radius}
        style={{
          ...circleStyles,
          strokeDasharray: secondaryStrokeDasharray(),
          transform: secondaryTransform(),
          stroke: secondaryStroke(),
          opacity: secondaryOpacity(),
        }}
        className={cn('', typeof className === 'object' && className?.secondaryClassName)}
      />

      {/* primário */}
      <circle
        cx={circleSize / 2}
        cy={circleSize / 2}
        r={radius}
        style={{
          ...circleStyles,
          strokeDasharray: primaryStrokeDasharray(),
          transform: primaryTransform(),
          stroke: primaryStroke(),
          opacity: primaryOpacity(),
        }}
        className={cn('', typeof className === 'object' && className?.primaryClassName)}
      />

      {showValue && (
        <text
          x='50%'
          y='50%'
          textAnchor='middle'
          dominantBaseline='middle'
          alignmentBaseline='central'
          fill='currentColor'
          fontSize={36}
          className={cn('font-semibold', typeof className === 'object' && className?.textClassName)}
        >
          {Math.round(strokePercent)}
        </text>
      )}
    </svg>
  )
}

export { Gauge }
