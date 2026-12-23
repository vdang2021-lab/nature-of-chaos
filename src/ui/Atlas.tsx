import { useMemo, useState } from 'react'
import { Check, Trash2, X } from 'lucide-react'
import { systems, type System } from '../data/systems.ts'
import { saved, forget } from '../data/custom.ts'
import { Solver } from '../physics/integrator.ts'
import { transform } from '../physics/frames.ts'
import type { Session } from '../session.ts'
import { IconButton } from './common.tsx'

const groups = ['All', 'Periodic orbits', 'Astronomy', 'Experiments', 'Saved']
function group(s: System) {
  return s.category === 'Mathematical solution'
    ? 1
    : s.category === 'Numerical experiment'
      ? 3
      : s.id === 'custom'
        ? 4
        : 2
}
const previews = new WeakMap<System, string[]>()
function miniature(s: System) {
  if (previews.has(s)) return previews.get(s)!
  const sim = new Solver(s.bodies, s.G, 1e-8),
    p = [[], [], []] as number[][][]
  for (let j = 0; j <= 320; j++) {
    const f = transform(sim.state, sim.masses, s.frame ?? 'Barycentric')
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = f(i)
      if (((s.id === 'moon' || s.id === 'webb') && i === 0) || (s.id === 'alpha' && i === 2)) continue
      p[i].push([x, -y + 0.55 * z])
    }
    try {
      sim.advance(s.cycle / 320)
    } catch {
      break
    }
    if (sim.accepted > 12000) break
  }
  const all = p.flat(),
    x = all.map((o) => o[0]),
    y = all.map((o) => o[1])
  const w = Math.max(...x) - Math.min(...x),
    h = Math.max(...y) - Math.min(...y)
  const scale = Math.min(185 / Math.max(w, 1e-12), 88 / Math.max(h, 1e-12))
  const mx = Math.min(...x) + w / 2,
    my = Math.min(...y) + h / 2
  const path = p.map((list) =>
    list
      .map(([a, b]) =>
        [(a - mx) * scale + 120, (b - my) * scale + 55].map((t) => t.toFixed(2)).join(','),
      )
      .join(' '),
  )
  previews.set(s, path)
  return path
}
export function Preview({ system: s }: { system: System }) {
  const list = useMemo(() => miniature(s), [s])
  return (
    <svg viewBox="0 0 240 110" className="preview" aria-hidden="true">
      {list.map((path, i) => {
        if (!path) return null
        const color = s.bodies[i].color
        const dots = path.split(' '),
          [x, y] = dots[Math.min(34, dots.length - 1)].split(',')
        return (
          <g key={i} fill="none" stroke={color}>
            <polyline points={path} strokeWidth={1.15} opacity=".56" />
            <polyline points={path.split(' ').slice(0, 108).join(' ')} strokeWidth={1.5} opacity=".93" />
            <circle
              cx={x}
              cy={y}
              r="3.8"
              fill={color}
              style={{ filter: 'drop-shadow(0 0 5px ' + color + ')' }}
            />
          </g>
        )
      })}
    </svg>
  )
}

export function Atlas({ app: a }: { app: Session }) {
  const [custom, setCustom] = useState(saved)
  const category = a.atlasCategory
  return (
    <section className="atlas">
      <div className="atlasInner">
        <div className="row">
          <h1>Atlas</h1>
          <IconButton title="Back to Observatory" icon={X} action={() => a.changeMode('Observatory')} />
        </div>
        <div className="tabs">
          {groups.map((g) => (
            <button
              key={g}
              className={category === g ? 'selected' : ''}
              onClick={() => {
                a.atlasCategory = g
                a.refresh()
              }}
            >
              {g}
            </button>
          ))}
        </div>
        {groups.slice(1).map((title, j) => {
          if (category !== 'All' && category !== title) return null
          const subset = [...systems, ...custom].filter((s) => group(s) === j + 1)
          if (!subset.length && category === 'All') return null
          return (
            <section key={title}>
              <h3 className="eyebrow">{title}</h3>
              {!subset.length && (
                <div className="empty">
                  <p>Save a configuration in the Laboratory to find it here.</p>
                  <button className="action" onClick={() => a.changeMode('Laboratory')}>
                    Open Laboratory
                  </button>
                </div>
              )}
              <div className="catalog">
                {subset.map((s) => (
                  <div key={s.name} className="entry">
                    <button className="catalogButton" onClick={() => a.select(s)}>
                      <Preview system={s} />
                      <h2>
                        {s.name}
                        {a.system.name === s.name && <Check size={16} />}
                      </h2>
                      <p>{s.summary}</p>
                    </button>
                    {s.id === 'custom' && (
                      <IconButton
                        title={'Delete ' + s.name}
                        className="delete"
                        icon={Trash2}
                        action={() => {
                          forget(s.name)
                          setCustom(saved())
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>
            </section>
          )
        })}
      </div>
    </section>
  )
}
