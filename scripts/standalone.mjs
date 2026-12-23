// Keep a conventional cacheable production site, and build a matching local
// copy with embedded fonts, application code, inline worker and stylesheet.
import { readFileSync, writeFileSync } from 'node:fs'
const read = (file) => readFileSync(new URL('../dist/' + file, import.meta.url))
const uri = (f, mime) => 'data:' + mime + ';base64,' + read(f).toString('base64')
const index = read('index.html').toString()
const script = index.match(/<script[^>]*src="([^"]+)"[^>]*><\/script>/)
const link = index.match(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/)
const style = read(link[1])
  .toString()
  .replace(/url\(([^)]+\.woff2)\)/g, (_, name) => 'url(' + uri('assets/' + name, 'font/woff2') + ')')
const js = read(script[1]).toString().replaceAll('</script', '<\\/script')
const output = index
  .replace(script[0], () => '<script type="module">' + js + '</script>')
  .replace(link[0], () => '<style>' + style + '</style>')
  .replaceAll('./mark.svg', uri('mark.svg', 'image/svg+xml'))
const notices = read('THIRD-PARTY-NOTICES.txt').toString().replaceAll('--', '—')
writeFileSync(
  new URL('../dist/standalone.html', import.meta.url),
  output + '\n<!--\n' + notices + '\n-->',
)
