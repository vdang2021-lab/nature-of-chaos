import {
  Camera,
  Check,
  ChevronRight,
  Expand,
  ExternalLink,
  Minus,
  Plus,
  RotateCcw,
  Scan,
  Settings2,
} from 'lucide-react'
import { type Session } from '../session.ts'
import { systems, units, type Frame } from '../data/systems.ts'
import { Dot, IconButton, Panel, Range, Select, Toggle, numeric } from './common.tsx'
import { saved } from '../data/custom.ts'
import { samples } from '../physics/simulation.ts'

export function FrameSelect({ app }: { app: Session }) {
  return (
    <Select
      label="Reference frame"
      value={app.frame}
      options={[
        'Inertial',
        'Barycentric',
        'Rotating',
        ...app.system.bodies.map((b, i) => ['Body ' + (i + 1), b.name] as [string, string]),
      ]}
      action={(v) => app.setFrame(v as Frame)}
    />
  )
}
export function Precision({ app }: { app: Session }) {
  return (
    <Select
      label="Tolerance"
      value={String(app.tolerance)}
      options={[
        [String(1e-9), '10⁻⁹ · Fast'],
        [String(1e-11), '10⁻¹¹ · Standard'],
        [String(1e-13), '10⁻¹³ · Fine'],
      ]}
      action={(v) => {
        app.tolerance = +v
        app.sim.a.tolerance = +v
        if (app.sim.b) app.sim.b.tolerance = +v
        app.refresh()
      }}
    />
  )
}
export function TrailRange({ app }: { app: Session }) {
  return (
    <Range
      label="Trail length"
      min={0}
      max={2}
      step={0.05}
      value={app.trail}
      format={(v) => (v === 0 ? 'Off' : Math.round(v * 100) + '%')}
      action={(v) => {
        app.trail = v
        app.refresh()
      }}
    />
  )
}
export function Panels({ app: a }: { app: Session }) {
  const p = a.panel,
    s = a.system,
    sim = a.sim,
    cam = a.camera,
    [lu, tu, mu] = units(s)
  const update = (f: () => void) => {
    f()
    a.refresh()
  }
  if (!p) return null
  if (p === 'speed')
    return (
      <div className="panel speed" data-popover role="dialog" aria-label="Simulation speed">
        <div className="eyebrow">Time scale</div>
        {[0.1, 0.25, 0.5, 1, 2, 5, 10].map((v) => (
          <button
            key={v}
            className={'option ' + (a.speed === v ? 'selected' : '')}
            onClick={() => {
              a.speed = v
              a.toggle(null)
            }}
          >
            {v}× {v === a.speed && <Check size={16} />}
          </button>
        ))}
        <small>
          1× advances {numeric(s.rate ?? s.cycle / 28)} {tu} each second.
        </small>
      </div>
    )
  if (p === 'switch')
    return (
      <Panel app={a} title="Choose a system">
        {[...systems, ...saved()].map((o, i) => (
          <button
            key={i}
            className={'option ' + (o.name === s.name ? 'selected' : '')}
            onClick={() => a.select(o, a.mode === 'Chaos')}
          >
            {o.name}
            {o.name === s.name && <Check size={16} />}
          </button>
        ))}
        <hr />
        <button className="option link" onClick={() => a.changeMode('Atlas')}>
          Explore the Atlas <ChevronRight size={16} />
        </button>
      </Panel>
    )
  if (p === 'details')
    return (
      <Panel app={a} title={s.name}>
        <span className="eyebrow">{s.category}</span>
        {s.details.split('\n').map((t) => (
          <p key={t}>{t}</p>
        ))}
        {s.period && (
          <div className="row data">
            Period{' '}
            <code>
              {numeric(s.period)} {tu}
            </code>
          </div>
        )}
        <details>
          <summary>Model &amp; initial conditions</summary>
          <p>{s.model}</p>
          <p>
            Positions in {lu}, velocities in {lu}/{tu}, masses in {mu}.{' '}
            {tu === 'TU'
              ? 'LU, TU and MU are the model’s length, time and mass units.'
              : 'AU is the astronomical unit, yr a Julian year and M☉ one solar mass.'}{' '}
            G = {s.G.toPrecision(11)}. Values below are inertial.
          </p>
          {s.bodies.map((b) => (
            <div className="initial" key={b.name}>
              <b>
                <Dot color={b.color} />
                {b.name}
              </b>
              <code>
                m = {b.mass}
                <br />r = ({b.position.join(', ')})<br />v = ({b.velocity.join(', ')})
                {b.radius && (
                  <>
                    <br />
                    radius ≈ {numeric(b.radius)} {lu}
                  </>
                )}
              </code>
            </div>
          ))}
        </details>
        {s.sources.length > 0 && (
          <details>
            <summary>Sources &amp; further reading</summary>
            {s.sources.map(([label, url]) => (
              <a key={url} href={url} target="_blank" rel="noreferrer">
                {label}
                <ExternalLink size={14} />
              </a>
            ))}
          </details>
        )}
        <button className="action" onClick={() => a.changeMode('Laboratory')}>
          <Settings2 size={17} />
          Open in Laboratory
        </button>
      </Panel>
    )
  if (p === 'settings')
    return (
      <Panel app={a} title="Settings">
        <Select
          label="Visual quality"
          value={a.quality}
          options={['High', 'Balanced', 'Eco']}
          action={(v) => update(() => (a.quality = v as Session['quality']))}
        />
        <Range
          label="Starfield"
          value={a.stars}
          min={0}
          max={1}
          step={0.05}
          format={(v) => Math.round(v * 100) + '%'}
          action={(v) => update(() => (a.stars = v))}
        />
        <TrailRange app={a} />
        <Toggle
          label="Body labels"
          checked={a.labels}
          action={() => update(() => (a.labels = !a.labels))}
        />
        <Toggle
          label="Reduced motion"
          checked={a.reduced}
          action={() => update(() => (a.reduced = !a.reduced))}
        />
        {s.bodies.some((b) => b.radius) && (
          <Toggle
            label="Enhanced body sizes"
            checked={a.enhanced}
            action={() => update(() => (a.enhanced = !a.enhanced))}
          />
        )}
        <small>
          {s.bodies.some((b) => b.radius)
            ? 'At physical scale, some bodies may be smaller than a pixel. Probes always use markers.'
            : 'Point masses use enlarged markers.'}{' '}
          Display sizes never affect gravity.
        </small>
        <hr />
        <FrameSelect app={a} />
        <Precision app={a} />
        <button className="option" onClick={() => a.toggle('diagnostics')}>
          Numerical diagnostics
          <ChevronRight size={16} />
        </button>
        <button className="option" onClick={() => a.toggle('help')}>
          Controls &amp; shortcuts
          <ChevronRight size={16} />
        </button>
        {document.fullscreenEnabled && (
          <button
            className="option"
            onClick={async () => {
              try {
                document.fullscreenElement
                  ? await document.exitFullscreen()
                  : await document.documentElement.requestFullscreen()
                a.toggle(null)
              } catch {
                a.show('Fullscreen is unavailable.')
              }
            }}
          >
            {document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen'}
            <Expand size={16} />
          </button>
        )}
      </Panel>
    )
  if (p === 'camera')
    return (
      <Panel app={a} title="Camera">
        <Select
          label="Track"
          value={String(cam.track)}
          options={[
            ['-1', 'Free camera'],
            ...(s.id === 'alpha'
              ? [['-2', 'Inner binary'] as [string, string]]
              : s.id === 'webb'
                ? [['-3', 'L2 region'] as [string, string]]
                : []),
            ...s.bodies.map((b, i) => [String(i), b.name] as [string, string]),
          ]}
          action={(v) =>
            update(() => {
              cam.track = +v
              cam.auto = false
            })
          }
        />
        <div className="row">
          Zoom{' '}
          <div className="segment zoom">
            <IconButton icon={Minus} title="Zoom out" action={() => cam.magnify(1 / 1.45)} />
            <code>{Number(cam.zoom.toPrecision(3))}×</code>
            <IconButton icon={Plus} title="Zoom in" action={() => cam.magnify(1.45)} />
          </div>
        </div>
        <div className="segment">
          {(['top', 'angled', 'edge'] as const).map((name) => (
            <button key={name} onClick={() => cam.orientation(name)}>
              {name === 'top' ? 'Top down' : name === 'angled' ? 'Oblique' : 'Edge on'}
            </button>
          ))}
        </div>
        <Toggle
          label="Auto framing"
          checked={cam.auto}
          action={() => update(() => (cam.auto = !cam.auto))}
        />
        <FrameSelect app={a} />
        <small>
          {a.frame === 'Rotating'
            ? 'The x-axis follows the first two bodies in the orbital xy plane.'
            : a.frame === 'Barycentric'
              ? 'Coordinates follow the center of mass.'
              : a.frame === 'Inertial'
                ? 'Coordinates use the original, fixed axes and origin.'
                : 'The origin moves with the selected body.'}{' '}
          Drag to orbit. Scroll or pinch to zoom.
        </small>
        <hr />
        <button className="option" onClick={() => a.overview()}>
          Whole system
          <Scan size={16} />
        </button>
        <button
          className="option"
          onClick={() => {
            cam.reset(s)
            a.frame = s.frame ?? 'Barycentric'
            a.refresh()
          }}
        >
          Reset camera
          <RotateCcw size={16} />
        </button>
        <button className="option" onClick={() => a.capture()}>
          Save image
          <Camera size={16} />
        </button>
      </Panel>
    )
  if (p === 'trails')
    return (
      <Panel app={a} title="Orbital trails">
        <TrailRange app={a} />
        <small>
          Shows up to {numeric(s.cycle * a.trail * (a.layer === 'Trajectory' ? 1 : (s.history ?? 0.75)))}{' '}
          {tu} of motion. Fainter points are older.{' '}
          {s.history && !sim.b ? 'Initial trails come from backward integration.' : ''}
        </small>
        <Toggle
          label="Body labels"
          checked={a.labels}
          action={() => update(() => (a.labels = !a.labels))}
        />
        <FrameSelect app={a} />
      </Panel>
    )
  if (p === 'diagnostics') {
    const z = sim.a,
      d = z.measure(),
      e0 = z.initial.energy
    const values = [
      ['Time', numeric(sim.time) + ' ' + tu],
      ['Total energy', numeric(d.energy)],
      [
        'Relative energy error',
        e0 === 0 ? 'Undefined (E₀ = 0)' : (Math.abs(d.energy - e0) / Math.abs(e0)).toExponential(3),
      ],
      ['Momentum |P|', Math.hypot(...d.momentum).toExponential(4)],
      ['Angular momentum |L|', Math.hypot(...d.angular).toExponential(4)],
      ['Closest pair', numeric(d.separation) + ' ' + lu],
      ['Accepted steps', z.accepted.toLocaleString()],
      ['Rejected steps', z.rejected.toLocaleString()],
      ['Sample interval', numeric(s.cycle / samples) + ' ' + tu],
    ]
    return (
      <Panel app={a} title="Diagnostics">
        <div className="eyebrow">Dormand–Prince 5(4)</div>
        {values.map(([k, v]) => (
          <div className="row data" key={k}>
            {k}
            <code>{v}</code>
          </div>
        ))}
        <Precision app={a} />
        <small>
          Inertial quantities in {mu}, {lu} and {tu}.{' '}
          {sim.b ? 'Values shown for the original run. ' : ''}Zero-mass probes do not contribute to the
          conserved totals. Reset to apply a new tolerance from time zero.
        </small>
      </Panel>
    )
  }
  if (p === 'experiment')
    return (
      <Panel app={a} title="Reading divergence">
        <p>
          Both systems start at the same time. Only the x coordinate of {s.bodies[0].name} changes in the
          blue run. Moving the slider resets both clocks.
        </p>
        <p>
          We square the distance between each matching pair, average the three values and take the square
          root. The graph shows that separation on a logarithmic scale. Each power of ten is a tenfold
          change.
        </p>
        <p>
          For the Pythagorean Triple, try 5× speed and watch the chart as the bodies pass close together.
          A small shift can change which two form a pair.
        </p>
        <small>
          Distance uses the original inertial coordinates. The display frame can hide a common
          translation. Growth over a short run alone does not prove chaos. Check sensitivity to the
          solver tolerance as well.
        </small>
      </Panel>
    )
  if (p === 'help')
    return (
      <Panel app={a} title="Controls">
        <p>
          Drag to orbit the camera. Pinch or scroll to zoom. Select a body to follow it. Double-click
          empty space to reframe.
        </p>
        {[
          ['Play or pause', 'Space'],
          ['Restart', 'R'],
          ['Step forward', '.'],
          ['Time scale', '[  ]'],
          ['Cycle views', 'V'],
          ['Diagnostics', 'D'],
          ['Camera', 'C'],
          ['Save image', 'S'],
          ['Hide controls', 'H'],
          ['Close or return', 'Esc'],
          ['This guide', '?'],
        ].map(([label, key]) => (
          <div className="row data" key={key}>
            {label}
            <kbd>{key}</kbd>
          </div>
        ))}
      </Panel>
    )
  return null
}
