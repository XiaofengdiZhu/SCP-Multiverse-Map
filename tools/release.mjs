import { build } from 'esbuild'
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
  readdirSync,
  copyFileSync,
} from 'node:fs'
import { combine, compress, readModel } from './glb.mjs'
const bench = process.argv.includes('--bench')
const variants = ['split', 'overview', 'regions']
const files = readdirSync('assets')
  .filter((name) => name.endsWith('.glb'))
  .sort()
const models = new Map(files.map((file) => [file, readModel(read('assets/' + file))]))
const far = [...models]
  .filter(([file]) => file.endsWith('-far.glb'))
  .map(([file, m]) => [file.slice(0, -8), m])
const groups = {
  overview: far,
  core: far.filter(([id]) => ['alagadda', 'scarlet-king'].includes(id)),
}
const compressed = new Map([...models].map(([file, m]) => [file, compress(m)]))
for (const [id, entries] of Object.entries(groups))
  compressed.set(id + '.glb', compress(combine(entries)))
for (const [file, data] of compressed) console.log(file, data.length)
for (const mode of bench ? variants : ['regions']) {
  const out = bench ? 'temp/benchmark/' + mode : 'dist'
  mkdirSync(out + '/assets', { recursive: true })
  const pack = { overview: 'overview', regions: 'core' }[mode]
  const packs = Object.fromEntries(
    (groups[pack] ?? groups.core).map(([id]) => [id, pack ?? id + '-far']),
  )
  for (const file of files) write(out + '/assets/' + file, compressed.get(file))
  if (pack) write(out + '/assets/' + pack + '.glb', compressed.get(pack + '.glb'))
  const entry = read('atlas.js', 'utf8')
  // Exercise the normal preload while leaving continuous scene draws off.
  const source = bench
    ? 'primePanorama();\n' + entry + '\n' + read('tests/startup-probe.js', 'utf8')
    : entry
  await build({
    stdin: { contents: source, resolveDir: process.cwd(), sourcefile: 'atlas.js' },
    bundle: true,
    minify: true,
    format: 'esm',
    target: 'es2022',
    charset: 'utf8',
    define: { ATLAS_PACKS: JSON.stringify(packs) },
    outfile: out + '/atlas.js',
  })
  copyFileSync('index.html', out + '/index.html')
  copyFileSync('LICENSE', out + '/LICENSE.txt')
  copyFileSync('CREDITS.txt', out + '/CREDITS.txt')
  copyFileSync('vendor/LICENSE', out + '/THREE-LICENSE.txt')
  copyFileSync('vendor/meshopt/LICENSE', out + '/MESHOPT-LICENSE.txt')
  write(out + '/.nojekyll', '')
}
