import { scan } from './search.ts'

self.onmessage = ({ data }: { data: { seed: string; total: number } }) => {
  const list = scan(data.seed, data.total, (done) => {
    if (done % 8 === 0) self.postMessage({ done })
  })
  self.postMessage({ list })
}
