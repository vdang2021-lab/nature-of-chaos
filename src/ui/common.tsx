import { ChevronDown, X, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Session } from '../session.ts'

export function IconButton({
  title,
  icon: Icon,
  action,
  active = false,
  className = '',
  size = 19,
  disabled = false,
}: {
  title: string
  icon: LucideIcon
  action: () => void
  active?: boolean
  className?: string
  size?: number
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      className={'icon ' + (active ? 'active ' : '') + className}
      onClick={action}
      disabled={disabled}
      aria-label={title}
      title={title}
    >
      <Icon size={size} strokeWidth={1.6} />
    </button>
  )
}
export function Select({
  label,
  value,
  options,
  action,
}: {
  label: string
  value: string
  options: (string | [string, string])[]
  action: (v: string) => void
}) {
  return (
    <label className="row">
      <span>{label}</span>
      <span className="select">
        <select aria-label={label} value={value} onChange={(e) => action(e.target.value)}>
          {options.map((o) =>
            Array.isArray(o) ? (
              <option key={o[0]} value={o[0]}>
                {o[1]}
              </option>
            ) : (
              <option key={o}>{o}</option>
            ),
          )}
        </select>
        <ChevronDown size={14} />
      </span>
    </label>
  )
}
export function Range({
  label,
  value,
  min,
  max,
  step = 1,
  action,
  format,
}: {
  label: string
  value: number
  min: number
  max: number
  step?: number
  action: (v: number) => void
  format?: (v: number) => string
}) {
  return (
    <label className="slider">
      <span className="row">
        {label}
        <output>{format ? format(value) : value}</output>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--progress': (100 * (value - min)) / (max - min) + '%' } as React.CSSProperties}
        onChange={(e) => action(+e.target.value)}
      />
    </label>
  )
}
export function Toggle({
  label,
  checked,
  action,
}: {
  label: string
  checked: boolean
  action: () => void
}) {
  return (
    <button type="button" className="row toggle" role="switch" aria-checked={checked} onClick={action}>
      {label}
      <span />
    </button>
  )
}
export function Panel({
  app,
  title,
  children,
  extra = '',
}: {
  app: Session
  title: string
  children: ReactNode
  extra?: string
}) {
  return (
    <section
      className={'panel ' + app.panel + ' ' + extra}
      role="dialog"
      aria-label={title}
      data-popover
    >
      <div className="panelHead">
        <h2>{title}</h2>
        <IconButton title="Close" icon={X} action={() => app.toggle(null)} />
      </div>
      {children}
    </section>
  )
}
export function Dot({ color }: { color: string }) {
  return <i className="dot" style={{ backgroundColor: color, color }} />
}
export function numeric(x: number) {
  return x === 0
    ? '0'
    : Math.abs(x) < 0.0001 || Math.abs(x) > 100000
      ? x.toExponential(4)
      : Number(x.toPrecision(7)).toString()
}
