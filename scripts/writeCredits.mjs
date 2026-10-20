// Writes public/gear/CREDITS.md: who took each photo and under which license.
// CC BY / CC BY-SA photos legally require this credit to stay with them. Run: node scripts/writeCredits.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const { items } = JSON.parse(readFileSync(join(root, 'src', 'data', 'gearCatalog.json'), 'utf8'))
const rows = items.filter((i) => i.image).sort((a, b) => a.name.localeCompare(b.name))

const lines = [
  '# Gear photo credits',
  '',
  'These product photos come from Wikimedia Commons and are used under their open licenses.',
  'If you publish or share this app, keep this file with the photos. Specs come from Wikipedia (CC BY-SA 4.0).',
  '',
  '| Photo | Item | Photographer | License | Source |',
  '|---|---|---|---|---|',
  ...rows.map((i) => {
    const lic = i.image.licenseUrl ? `[${i.image.license}](${i.image.licenseUrl})` : i.image.license
    return `| ${i.image.localFile} | ${i.name} | ${i.image.author.replace(/\|/g, '/')} | ${lic} | [Commons](${i.image.sourceUrl}) |`
  }),
  '',
]
writeFileSync(join(root, 'public', 'gear', 'CREDITS.md'), lines.join('\n'))
console.log(`Wrote credits for ${rows.length} photos.`)
