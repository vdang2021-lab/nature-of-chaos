import { useState, useRef, useEffect, useMemo } from 'react'
import DiscoveryWorker from '../physics/discovery.worker.ts?worker&inline'
import { type Candidate } from '../physics/search.ts'
import { custom } from '../data/custom.ts'
import { defaultSystem, type System } from '../data/systems.ts'
import { Preview } from './Atlas.tsx'

const count = 128
export function Discovery({ seed, load }: { seed: string; load: (s: System) => void }) {
  const worker = useRef<Worker>()
  const [done, setDone] = useState(-1)
  const [results, setResults] = useState<Candidate[]>()
  const [used, setUsed] = useState('')
  const [failed, setFailed] = useState(false)
  useEffect(() => () => worker.current?.terminate(), [])
  const candidates = useMemo(
    () =>
      (results ?? []).map((c) =>
        custom(
          {
            ...defaultSystem,
            cycle: c.returnTime,
            bodies: c.bodies.map((b, i) => ({ ...defaultSystem.bodies[i], ...b })),
          },
          'Candidate ' + used + ' · ' + (c.index + 1),
        ),
      ),
    [results, used],
  )
  function start() {
    if (worker.current) {
      worker.current.terminate()
      worker.current = undefined
      setDone(-1)
      return
    }
    setFailed(false)
    setUsed(seed)
    setResults(undefined)
    setDone(0)
    const w = new DiscoveryWorker()
    worker.current = w
    w.onmessage = ({ data }) => {
      if (data.list) {
        setResults(data.list)
        setDone(-1)
        w.terminate()
        worker.current = undefined
      } else setDone(data.done)
    }
    w.onerror = () => {
      setDone(-1)
      setFailed(true)
      w.terminate()
      worker.current = undefined
    }
    w.postMessage({ seed, total: count })
  }
  return (
    <details className="discovery">
      <summary>Orbital discovery</summary>
      <small>
        Search {count} symmetric starts using the seed above. Lower scores mean a closer return in
        position and velocity. Candidates are unverified.
      </small>
      <button className="link" onClick={start}>
        {done < 0 ? 'Search for near returns' : 'Stop search · ' + done + ' / ' + count}
      </button>
      {failed && <small role="alert">The search worker could not start in this browser.</small>}
      {results?.length === 0 && <small>No bounded trials met the filter. Try a different seed.</small>}
      {results?.map((c, i) => {
        const s = candidates[i]
        return (
          <button key={c.index} className="candidate" onClick={() => load(s)}>
            <Preview system={s} />
            <span>
              Trial {c.index + 1}
              <small>
                Score {c.residual.toFixed(4)}
                <br />t = {c.returnTime.toFixed(2)} TU
              </small>
            </span>
          </button>
        )
      })}
      {results && results.length > 0 && (
        <small>
          Select a trial to load its starting state. Press play to explore it or edit the name and save.
        </small>
      )}
    </details>
  )
}
