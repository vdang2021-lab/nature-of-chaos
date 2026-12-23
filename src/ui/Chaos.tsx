import { ChevronDown, RotateCcw } from 'lucide-react'
import { type Session } from '../session.ts'
import { units } from '../data/systems.ts'
import { IconButton, Range } from './common.tsx'

function chart(a: Session) {
  const { points, time } = a.sim
  const log = (v: number) => Math.log10(Math.max(v, 1e-16))
  const lo = Math.floor(Math.min(...points.map((p) => log(p.value))))
  const hi = Math.max(lo + 2, Math.ceil(Math.max(...points.map((p) => log(p.value)))))
  const coords = points
    .map((p) =>
      [(500 * p.time) / Math.max(time, a.sim.dt), 51 - (47 * (log(p.value) - lo)) / (hi - lo)].join(','),
    )
    .join(' ')
  return (
    <div className="chart">
      <div className="axis">
        <span>
          10<sup>{hi}</sup>
        </span>
        <span>
          10<sup>{lo}</sup>
        </span>
      </div>
      <svg
        viewBox="0 0 500 54"
        preserveAspectRatio="none"
        role="img"
        aria-label="Logarithmic RMS position separation versus simulation time"
      >
        <path d="M0 4H500 M0 27H500 M0 51H500" stroke="#bec8ff33" strokeDasharray="3 4" />
        <polyline
          points={coords}
          stroke="#f2c38f"
          strokeWidth="1.8"
          vectorEffect="non-scaling-stroke"
          fill="none"
        />
      </svg>
      <div className="timeAxis">
        <span>0</span>
        <span>
          {time.toFixed(3)} {units(a.system)[1]}
        </span>
      </div>
    </div>
  )
}
export function Chaos({ app: a }: { app: Session }) {
  const { sim, system: s } = a
  return (
    <section className={'chaos ' + a.comparison.toLowerCase()}>
      <div className="chaosName">
        <div className="eyebrow">Sensitivity to initial conditions</div>
        <button className="titleButton" onClick={() => a.toggle('switch')}>
          <h1>{s.name}</h1>
          <ChevronDown size={19} />
        </button>
      </div>
      <div className="segment compare">
        {(['Split', 'Overlay'] as const).map((name) => (
          <button
            key={name}
            className={a.comparison === name ? 'selected' : ''}
            onClick={() => {
              a.comparison = name
              a.refresh()
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <span className="run original">Original</span>
      <span className="run other">Perturbed</span>
      <div className="comparisonData">
        <div className="perturb">
          <Range
            label={'Initial Δx · ' + s.bodies[0].name}
            min={-9}
            max={-1}
            step={1}
            value={Math.log10(a.delta)}
            format={(v) => (10 ** v).toExponential(0) + ' ' + units(s)[0]}
            action={(v) => {
              a.delta = 10 ** v
              a.reset()
            }}
          />
          <IconButton icon={RotateCcw} title="Replay experiment" action={() => a.reset(true)} />
        </div>
        <button className="rms" aria-label="Explain divergence" onClick={() => a.toggle('experiment')}>
          <span>RMS separation ⓘ</span>
          <code>
            {sim.distance.toExponential(3)} {units(s)[0]}
          </code>
        </button>
        {chart(a)}
      </div>
    </section>
  )
}
