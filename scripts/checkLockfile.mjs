// Checks that package-lock.json carries the platform-specific build of every native dependency for the
// platforms we care about. npm only writes these when they are installed, so a lockfile made on Windows can
// be missing the macOS ones, and then `npm ci` on a Mac installs a package that cannot run.
//   node scripts/checkLockfile.mjs
import { readFileSync } from 'node:fs'

const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'))
const PLATFORMS = ['darwin-arm64', 'darwin-x64', 'win32-x64', 'linux-x64']
const names = Object.keys(lock.packages).filter((n) => n)

// A package is "native" when the lockfile marks it as limited to certain operating systems.
const native = names.filter((n) => lock.packages[n].os)
const families = new Map()
for (const n of native) {
  const base = n.replace(/^node_modules\//, '')
  const family = base.replace(/-(darwin|win32|linux|freebsd|android|openharmony)-.*$/, '')
  if (!families.has(family)) families.set(family, new Set())
  for (const p of PLATFORMS) if (base.includes(`-${p}`)) families.get(family).add(p)
}

let missing = 0
console.log(`${names.length} packages, ${native.length} are platform-specific builds, in ${families.size} families.\n`)
for (const [family, have] of [...families].sort()) {
  const lacks = PLATFORMS.filter((p) => !have.has(p))
  if (have.size === 0) continue
  console.log(`${lacks.length ? '✘' : '✔'} ${family.padEnd(44)} ${PLATFORMS.map((p) => (have.has(p) ? p : `NO ${p}`)).join('  ')}`)
  missing += lacks.filter((p) => p.startsWith('darwin')).length
}
console.log(missing ? `\n${missing} macOS builds are missing. Regenerate the lockfile on the Mac with: rm -rf node_modules package-lock.json && npm install` : '\nEvery native dependency has its macOS build in the lockfile.')
process.exit(missing ? 1 : 0)
