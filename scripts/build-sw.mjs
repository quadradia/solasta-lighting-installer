// Writes dist/sw.js after `expo export -p web`: the app shell (every exported file) is precached so the
// installed app opens without signal, and a new build replaces the cache. API calls are never cached;
// work days logged offline are kept by the app's own queue, not by the service worker.
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const dist = 'dist'
const skip = new Set(['sw.js', 'metadata.json', '_headers', '_redirects'])

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? walk(path) : [path]
  })
}

const files = walk(dist)
  .map((path) => relative(dist, path).split(sep).join('/'))
  .filter((path) => !skip.has(path) && !path.endsWith('.map'))
  .sort()

const hash = createHash('sha256')
for (const file of files) hash.update(file).update(readFileSync(join(dist, file)))
const version = hash.digest('hex').slice(0, 12)

const urls = files.map((file) => (file === 'index.html' ? '/' : `/${file}`))
const template = readFileSync('scripts/sw.template.js', 'utf8')
writeFileSync(join(dist, 'sw.js'), template.replace('__VERSION__', version).replace('__PRECACHE__', JSON.stringify(urls)))
console.log(`sw.js: ${urls.length} files precached, version ${version}`)
