import { useEffect, useReducer, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Activity,
  Camera,
  ChevronDown,
  ChevronUp,
  CircleHelp,
  Crosshair,
  Expand,
  Eye,
  Info,
  Layers,
  Move3d,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Settings2,
  StepForward,
  Wind,
} from 'lucide-react'
import { layers, modes, Session } from './session.ts'
import { Scene } from './render/scene.ts'
import { IconButton } from './ui/common.tsx'
import { Panels } from './ui/panels.tsx'
import { Atlas } from './ui/Atlas.tsx'
import { Chaos } from './ui/Chaos.tsx'
import { Lab } from './ui/Lab.tsx'
import { units } from './data/systems.ts'
import './style.css'

const a = new Session()
function reframe() {
  a.camera.reset(a.system)
  a.frame = a.system.frame ?? 'Barycentric'
  a.refresh()
}
function hide() {
  a.hidden = !a.hidden
  a.panel = null
  a.refresh()
}
function step() {
  a.playing = false
  a.sim.step()
  a.refresh()
}
function changeView(i: number) {
  if (a.layer !== layers[i] && !a.reduced)
    a.canvas?.animate([{ opacity: 0.64 }, { opacity: 1 }], { duration: 260 })
  a.layer = layers[i]
  a.panel = null
  if (i >= 2 && Math.abs(Math.cos(a.camera.targetEl)) < 0.25) a.camera.orientation('angled')
  a.refresh()
}
function keys(e: KeyboardEvent) {
  if (e.altKey || e.metaKey || e.ctrlKey) return
  if (e.key === 'Escape') {
    if (a.hidden) hide()
    else if (a.panel) a.toggle(null)
    else a.changeMode('Observatory')
    return
  }
  if (
    a.mode === 'Atlas' ||
    e.repeat ||
    e.target instanceof HTMLInputElement ||
    e.target instanceof HTMLSelectElement
  )
    return
  if (e.code === 'Space' && e.target instanceof HTMLButtonElement && e.target.matches(':focus-visible'))
    return
  if (e.code === 'Space') {
    e.preventDefault()
    a.pause()
    return
  }
  switch (e.key.toLowerCase()) {
    case 'h':
      hide()
      break
    case 'r':
      a.reset()
      break
    case '.':
      step()
      break
    case 'v':
      changeView((layers.indexOf(a.layer) + 1) % 4)
      break
    case 'd':
      a.toggle('diagnostics')
      break
    case 's':
      a.capture()
      break
    case 'c':
      a.toggle('camera')
      break
    case '?':
      a.toggle('help')
      break
    case '[':
    case ']': {
      const speeds = [0.1, 0.25, 0.5, 1, 2, 5, 10]
      a.speed = speeds[Math.min(6, Math.max(0, speeds.indexOf(a.speed) + (e.key === '[' ? -1 : 1)))]
      a.refresh()
    }
  }
}

function Canvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    a.canvas = canvas
    const scene = new Scene(canvas)
    let lastMode = '',
      last = performance.now(),
      rendered = 0,
      ui = 0,
      frame = 0
    function loop(now: number) {
      frame = requestAnimationFrame(loop)
      const dt = (now - last) / 1000
      last = now
      if (document.hidden) return
      if (a.playing && a.mode !== 'Atlas' && dt > 0) {
        a.sim.advance(dt, a.speed)
        if (a.sim.error) a.playing = false
      }
      if (a.mode === 'Atlas' && lastMode === 'Atlas' && now - rendered < 350) return
      if (a.quality === 'Eco' && now - rendered < 30) return
      lastMode = a.mode
      scene.draw(a, now)
      rendered = now
      if (now - ui > 100) {
        ui = now
        a.refresh()
      }
    }
    frame = requestAnimationFrame(loop)
    const onOutside = (e: PointerEvent) => {
      if (!(e.target instanceof Element) || !a.panel) return
      if (e.target.closest('[data-popover],header,.ribbon,footer,.intro,.chaosName,canvas')) return
      a.toggle(null)
    }
    const visibility = () => {
      last = performance.now()
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      a.camera.magnify(Math.exp(-Math.min(160, Math.max(-160, e.deltaY)) * 0.00165))
    }
    let travel = 0
    const pointers = new Map<number, number[]>()
    const dist = () => {
      const [p, q] = [...pointers.values()]
      return Math.hypot(p[0] - q[0], p[1] - q[1])
    }
    canvas.onpointerdown = (e) => {
      if (a.panel) {
        a.toggle(null)
        travel = 100
        return
      }
      canvas.setPointerCapture(e.pointerId)
      pointers.set(e.pointerId, [e.clientX, e.clientY])
      travel = pointers.size > 1 ? 100 : 0
    }
    canvas.onpointermove = (e) => {
      const p = pointers.get(e.pointerId)
      if (!p) return
      if (pointers.size > 1) {
        const r = dist()
        pointers.set(e.pointerId, [e.clientX, e.clientY])
        if (r > 0 && dist() > 0) a.camera.magnify(dist() / r)
      } else {
        const dx = e.clientX - p[0],
          dy = e.clientY - p[1]
        travel += Math.hypot(dx, dy)
        a.camera.targetAz += dx * 0.006
        a.camera.targetEl += dy * 0.006
        pointers.set(e.pointerId, [e.clientX, e.clientY])
      }
    }
    canvas.onpointercancel = (e) => pointers.delete(e.pointerId)
    canvas.onpointerup = (e) => {
      if (!pointers.has(e.pointerId)) return
      pointers.delete(e.pointerId)
      if (travel < 5) {
        const hit = scene.hit.find((o) => Math.hypot(o.x - e.clientX, o.y - e.clientY) <= o.r + 6)
        if (hit) {
          a.camera.track = a.camera.track === hit.i ? -1 : hit.i
          a.camera.auto = false
          a.refresh()
        }
      }
    }
    canvas.ondblclick = reframe
    canvas.addEventListener('wheel', wheel, { passive: false })
    document.addEventListener('visibilitychange', visibility)
    document.addEventListener('keydown', keys)
    document.addEventListener('pointerdown', onOutside)
    return () => {
      cancelAnimationFrame(frame)
      canvas.removeEventListener('wheel', wheel)
      document.removeEventListener('visibilitychange', visibility)
      document.removeEventListener('keydown', keys)
      document.removeEventListener('pointerdown', onOutside)
    }
  }, [])
  return (
    <canvas
      ref={ref}
      className="space"
      aria-label="Live three-dimensional gravitational simulation. Drag to orbit and scroll to zoom."
    />
  )
}

function Header() {
  return (
    <header>
      <button className="brand" onClick={() => a.changeMode('Observatory')}>
        <img src="./mark.svg" alt="" />
        The Nature of Chaos
      </button>
      <nav aria-label="Main">
        {modes.map((m) => (
          <button
            key={m}
            aria-current={m === a.mode ? 'page' : undefined}
            onClick={() => a.changeMode(m)}
          >
            {m}
          </button>
        ))}
      </nav>
      <div className="tools">
        {a.mode === 'Atlas' ? (
          <IconButton
            title="Controls and shortcuts (?)"
            icon={CircleHelp}
            action={() => a.toggle('help')}
          />
        ) : (
          <>
            <IconButton title="Save image (S)" icon={Camera} action={() => a.capture()} />
            <IconButton
              title="Settings"
              icon={Settings2}
              active={a.panel === 'settings'}
              action={() => a.toggle('settings')}
            />
            <span className="divider" />
            <IconButton title="Hide controls (H)" icon={Expand} action={hide} />
          </>
        )}
      </div>
    </header>
  )
}

function Intro() {
  const s = a.system
  return (
    <section className={'intro ' + (s.name.length >= 14 ? 'long' : '')}>
      <div className="eyebrow">
        <i />
        {s.category}
      </div>
      <button
        className="titleButton"
        onClick={() => a.toggle('switch')}
        aria-label={'Change system, ' + s.name}
      >
        <h1>{s.name}</h1>
        <ChevronDown size={21} strokeWidth={1.45} />
      </button>
      <p>{s.summary}</p>
      <button className="about" onClick={() => a.toggle('details')}>
        <Info size={16} strokeWidth={1.6} />
        System details
      </button>
    </section>
  )
}

function Ribbon() {
  return (
    <div className="ribbon" aria-label="Visualization controls">
      {layers.map((l, i) => (
        <button
          key={l}
          aria-label={l + ' view'}
          data-tip={l + ' view'}
          className={'icon ' + (a.layer === l ? 'active' : '')}
          aria-pressed={a.layer === l}
          onClick={() => changeView(i)}
        >
          {i === 0 ? (
            <Orbit size={21} />
          ) : i === 1 ? (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M1 17C9 17 8 6 16 6c9 0 8 13-1 12C9 17 9 6 2 6" />
              <circle cx="12" cy="9" r="1.7" fill="currentColor" />
            </svg>
          ) : i === 2 ? (
            <Layers size={21} />
          ) : (
            <Move3d size={21} />
          )}
        </button>
      ))}
      <div />
      <button
        className={'icon ' + (a.panel === 'trails' ? 'active' : '')}
        data-tip="Orbital trails"
        aria-label="Orbital trails"
        onClick={() => a.toggle('trails')}
      >
        <Wind size={21} />
      </button>
      <button
        className={'icon ' + (a.panel === 'diagnostics' ? 'active' : '')}
        data-tip="Diagnostics"
        aria-label="Diagnostics"
        onClick={() => a.toggle('diagnostics')}
      >
        <Activity size={21} />
      </button>
    </div>
  )
}

function Dock() {
  const camera = a.camera.track
  const unit = units(a.system)[1]
  return (
    <footer>
      <button className="clock" onClick={() => a.toggle('diagnostics')} title="Numerical diagnostics">
        <span>
          <i className={a.playing ? 'running' : ''} />
          {a.playing ? 'Simulation time' : 'Paused'}
        </span>
        <strong>
          {a.sim.time.toFixed(3)} <em>{unit}</em>
        </strong>
      </button>
      <div className="dock">
        <IconButton icon={RotateCcw} title="Reset simulation (R)" size={19} action={() => a.reset()} />
        <button
          className="play"
          title={a.playing ? 'Pause (Space)' : 'Play (Space)'}
          aria-label={a.playing ? 'Pause' : 'Play'}
          onClick={() => a.pause()}
        >
          {a.playing ? (
            <Pause size={19} strokeWidth={2.5} fill="currentColor" />
          ) : (
            <Play size={19} fill="currentColor" />
          )}
        </button>
        <IconButton title="Step forward (.)" icon={StepForward} size={20} action={step} />
        <span className="divider" />
        <button className="rate" aria-label="Simulation speed" onClick={() => a.toggle('speed')}>
          {a.speed}×<ChevronDown size={15} />
        </button>
      </div>
      <div className="corner">
        <button className="cam" aria-label="Camera controls" onClick={() => a.toggle('camera')}>
          <Crosshair size={18} />
          {camera === -1
            ? 'Free camera'
            : camera === -2
              ? 'Inner binary'
              : camera === -3
                ? 'L2 region'
                : a.system.bodies[camera].name}
          <ChevronUp size={15} />
        </button>
        <span className="divider" />
        <IconButton
          title="Controls and shortcuts (?)"
          icon={CircleHelp}
          action={() => a.toggle('help')}
        />
      </div>
    </footer>
  )
}

function App() {
  const [, render] = useReducer((i) => i + 1, 0)
  a.refresh = render
  return (
    <main
      className={
        (a.mode === 'Atlas' ? 'browsing' : a.mode.toLowerCase()) + (a.reduced ? ' reduced' : '')
      }
    >
      <Canvas />
      {!a.hidden ? (
        <div className={'interface ' + a.layer.toLowerCase()}>
          <Header />
          {a.mode === 'Atlas' ? (
            <Atlas app={a} />
          ) : (
            <>
              {a.mode === 'Observatory' ? (
                <Intro />
              ) : a.mode === 'Laboratory' ? (
                <Lab app={a} />
              ) : (
                <Chaos app={a} />
              )}
              <Ribbon />
              {a.layer !== 'Celestial' && (
                <div className="explain">
                  <b>{a.layer}</b>
                  {a.layer === 'Potential'
                    ? 'Gravitational potential · log contours on z = 0'
                    : a.layer === 'Field'
                      ? 'Acceleration on z = 0 · direction only'
                      : 'Integrated paths · oldest to faintest'}
                </div>
              )}
              <Dock />
            </>
          )}
          <Panels app={a} />
        </div>
      ) : (
        <button className="reveal" aria-label="Show controls" title="Show controls (H)" onClick={hide}>
          <Eye size={19} />
        </button>
      )}
      {(a.notice || a.sim.error) && (
        <div className="toast" role="status">
          {a.sim.error || a.notice}
        </div>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
