import { Discovery } from './Discovery.tsx'
import { useRef, useState } from 'react'
import { Check, Download, Save, Shuffle, Upload, RotateCcw, X } from 'lucide-react'
import { type Session, download } from '../session.ts'
import { type System, systems, units } from '../data/systems.ts'
import { custom, randomSystem, saved, save } from '../data/custom.ts'
import { Dot, IconButton, Select } from './common.tsx'
import { FrameSelect, Precision, TrailRange } from './panels.tsx'

export function Lab({ app: a }: { app: Session }) {
  const [origin, setOrigin] = useState(a.system)
  const [draft, setDraft] = useState(() => structuredClone(a.system))
  const [name, setName] = useState(a.system.id === 'custom' ? a.system.name : a.system.name + ' study')
  const [seed, setSeed] = useState('314159')
  const [error, setError] = useState('')
  const [index, setIndex] = useState(0)
  const [dirty, setDirty] = useState(false)
  const [version, setVersion] = useState(0)
  const file = useRef<HTMLInputElement>(null)
  const body = draft.bodies[index]
  const [lu, tu, mu] = units(draft)
  function attempt(fn: () => void) {
    setError('')
    try {
      fn()
    } catch (e) {
      setError((e as Error).message)
    }
  }
  function launch(s: System) {
    a.system = s
    a.camera.reset(s)
    a.frame = s.frame ?? 'Barycentric'
    a.reset(false)
    setDraft(structuredClone(s))
    setVersion((v) => v + 1)
    setDirty(false)
    setError('')
    setName(s.id === 'custom' ? s.name : s.name + ' study')
  }
  const options = [...systems, ...saved()]
  if (!options.some((s) => s.name === origin.name)) options.push(origin)
  const change = (setter: () => void) => {
    setter()
    setDirty(true)
    a.playing = false
    a.refresh()
  }
  return (
    <aside className="lab">
      <div className="panelHead">
        <h2>Laboratory</h2>
        <IconButton icon={X} title="Close laboratory" action={() => a.changeMode('Observatory')} />
      </div>
      <Select
        label="Start from"
        value={String(options.findIndex((s) => s.name === origin.name))}
        options={options.map((o, i) => [String(i), o.name])}
        action={(v) => {
          const s = options[+v]
          setOrigin(s)
          launch(s)
        }}
      />
      <div className="segment bodies">
        {draft.bodies.map((b, i) => (
          <button key={i} className={index === i ? 'selected' : ''} onClick={() => setIndex(i)}>
            <Dot color={b.color} />
            {b.name}
          </button>
        ))}
      </div>
      <div key={index + '-' + version} className="inputs">
        <label className="row">
          Mass · {mu}
          <input
            aria-label="Mass"
            type="number"
            step="any"
            min="0"
            defaultValue={body.mass}
            onChange={(e) => change(() => (body.mass = e.target.valueAsNumber))}
          />
        </label>
        {(['position', 'velocity'] as const).map((field) => (
          <fieldset key={field}>
            <legend>
              Initial {field} · {field === 'position' ? lu : lu + '/' + tu}
            </legend>
            <div>
              {body[field].map((n, j) => (
                <label key={j}>
                  <span>{'xyz'[j]}</span>
                  <input
                    type="number"
                    aria-label={field + ' ' + 'xyz'[j]}
                    step="any"
                    defaultValue={n}
                    onChange={(e) => change(() => (body[field][j] = e.target.valueAsNumber))}
                  />
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <label className="row">
        Name
        <input
          aria-label="Configuration name"
          maxLength={54}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <div className="actions">
        <button
          className="action"
          onClick={() =>
            attempt(() => {
              launch(custom(draft, name))
              a.playing = true
              a.refresh()
            })
          }
        >
          <Check size={16} />
          Apply &amp; run
        </button>
        <IconButton
          title="Restore original configuration"
          icon={RotateCcw}
          action={() => launch(origin)}
        />
      </div>
      {dirty && <small>Edits are pending. Apply to restart from this state.</small>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <hr />
      <div className="row">
        <label className="seed">
          Seed
          <input
            aria-label="Random seed"
            value={seed}
            maxLength={20}
            onChange={(e) => setSeed(e.target.value)}
          />
        </label>
        <button
          className="link"
          onClick={() => {
            launch(randomSystem(seed))
            a.show('Generated a paused system from seed ' + seed)
          }}
        >
          <Shuffle size={16} />
          Generate
        </button>
      </div>
      <div className="fileButtons">
        <button
          onClick={() =>
            attempt(() => {
              const s = custom(draft, name)
              save(s)
              a.show('Saved ' + s.name + ' in Atlas')
            })
          }
        >
          <Save size={15} />
          Save
        </button>
        <button onClick={() => file.current?.click()}>
          <Upload size={15} />
          Import
        </button>
        <button
          onClick={() =>
            attempt(() =>
              download(
                new Blob([JSON.stringify(custom(draft, name), null, 2)], { type: 'application/json' }),
                'orbit.json',
              ),
            )
          }
        >
          <Download size={15} />
          Export
        </button>
        <input
          type="file"
          hidden
          ref={file}
          accept=".json,application/json"
          onChange={async (e) => {
            const f = e.target.files?.[0]
            e.target.value = ''
            if (!f) return
            try {
              if (f.size > 100000) throw Error('Choose a configuration smaller than 100 KB.')
              const obj = JSON.parse(await f.text())
              launch(custom(obj, obj.name))
            } catch {
              setError('Could not open this configuration. Select a valid orbit JSON file.')
            }
          }}
        />
      </div>
      <Discovery seed={seed} load={launch} />
      <FrameSelect app={a} />
      <Precision app={a} />
      <TrailRange app={a} />
      <small>
        Initial values are inertial. The selected reference frame affects only the display.
        Configurations with matching names replace earlier saves on this browser.
      </small>
    </aside>
  )
}
