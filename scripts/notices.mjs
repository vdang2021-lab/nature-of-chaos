import fs from 'node:fs'
const packages = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource-variable/newsreader',
  '@fontsource-variable/dm-sans',
]
const licenses = packages
  .map((name) => {
    const text = fs.readFileSync('node_modules/' + name + '/LICENSE', 'utf8')
    return name + '\n' + text.trim() + '\n'
  })
  .join('\n-----------------------------------------------\n\n')
fs.writeFileSync('public/THIRD-PARTY-NOTICES.txt', licenses)
