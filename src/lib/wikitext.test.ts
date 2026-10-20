import { describe, expect, it } from 'vitest'
import { cleanWikiValue, parseInfobox, splitTopLevel } from './wikitext'
import { extractSpecs } from './specs'

describe('splitTopLevel', () => {
  it('ignores pipes inside templates and links', () => {
    expect(splitTopLevel('a|{{x|y}}|[[p|q]]|b')).toEqual(['a', '{{x|y}}', '[[p|q]]', 'b'])
  })
})

describe('cleanWikiValue', () => {
  it('unwraps links, formatting, nbsp and html', () => {
    expect(cleanWikiValue("[[Full-frame digital SLR|Full-frame]] '''CMOS'''&nbsp;sensor<br>35&nbsp;mm")).toBe('Full-frame CMOS sensor, 35 mm')
  })
  it('turns val, convert and resx templates into readable text', () => {
    expect(cleanWikiValue('{{val|615|u=g}} (body only)')).toBe('615 g (body only)')
    expect(cleanWikiValue('{{Convert|134|*|101|*|70|mm|in|abbr=on}}')).toBe('134 × 101 × 70 mm')
    expect(cleanWikiValue('{{convert|830|g|oz}}')).toBe('830 g')
    expect(cleanWikiValue('{{resx|1280|960}}')).toBe('1280 × 960')
  })
  it('handles a whole size packed into one convert value, with or without spaces', () => {
    expect(cleanWikiValue('{{cvt| 138 x 97.5 x 88|mm|in}}')).toBe('138 × 97.5 × 88 mm')
    expect(cleanWikiValue('{{convert|138x98x88|mm}}')).toBe('138 × 98 × 88 mm')
  })
  it('removes stray semicolons left in lists', () => {
    expect(cleanWikiValue('LP-E6NH, LP-E6N, LP-E6;')).toBe('LP-E6NH, LP-E6N, LP-E6')
    expect(cleanWikiValue('a; b')).toBe('a; b')
  })
  it('drops citations, comments and footnotes', () => {
    expect(cleanWikiValue('45 MP<ref name="a">Some source</ref><!-- note -->{{cite web|url=x}}')).toBe('45 MP')
    expect(cleanWikiValue('69 mm{{cite web |last=Franke |first=Mark}}')).toBe('69 mm')
  })
  it('joins list templates and bullets', () => {
    expect(cleanWikiValue('{{unbulleted list|CFexpress|SD UHS-II}}')).toBe('CFexpress, SD UHS-II')
    expect(cleanWikiValue('{{indented plainlist|\n* RAW\n* JPEG\n}}')).toBe('RAW, JPEG')
  })
  it('returns nothing for empty, oversized or still-messy values', () => {
    expect(cleanWikiValue('')).toBe('')
    expect(cleanWikiValue('   ')).toBe('')
    expect(cleanWikiValue('x'.repeat(200))).toBe('')
    expect(cleanWikiValue('{{unknown|a|b}}')).toBe('')
    expect(cleanWikiValue('half {{open')).toBe('')
  })
})

const CAMERA = `{{Infobox camera
| camera_name = Test R5
| image = Test.jpg
| type = [[Full-frame]] mirrorless
| sensor_size = Full-frame
| res = 8192 × 5464 (44.8 MP)
| lens_mount = [[Canon RF mount|Canon RF]]
| speedRange = {{val|100|u=–}}51,200
| weight = {{val|738|u=g}}
| dimensions = {{convert|138|*|98|*|88|mm|in}}
| battery = LP-E6NH
| flash =
}}
The Test R5 is a camera.`

describe('parseInfobox / extractSpecs', () => {
  it('reads the kind and fields, respecting nested templates', () => {
    const box = parseInfobox(CAMERA)!
    expect(box.kind).toBe('camera')
    expect(box.fields['camera_name']).toBe('Test R5')
    expect(box.fields['dimensions']).toBe('{{convert|138|*|98|*|88|mm|in}}')
  })
  it('extracts labelled specs for a camera, in order, skipping empty fields', () => {
    const { specs } = extractSpecs(CAMERA)
    expect(specs.map((s) => s.label)).toEqual(['Type', 'Sensor', 'Resolution', 'Lens mount', 'ISO range', 'Weight', 'Dimensions', 'Battery'])
    expect(specs.find((s) => s.label === 'Weight')!.value).toBe('738 g')
    expect(specs.find((s) => s.label === 'Dimensions')!.value).toBe('138 × 98 × 88 mm')
    expect(specs.find((s) => s.label === 'Lens mount')!.value).toBe('Canon RF')
  })
  it('extracts lens specs', () => {
    const lens = `{{Infobox photographic lens|name=X|mount=Sony E-mount|flength=24-70mm|aperture=f/2.8|weight={{convert|695|g|oz}}}}`
    expect(extractSpecs(lens).specs).toEqual([
      { label: 'Mount', value: 'Sony E-mount' },
      { label: 'Focal length', value: '24-70mm' },
      { label: 'Aperture', value: 'f/2.8' },
      { label: 'Weight', value: '695 g' },
    ])
  })
  it('keeps only the battery model list, not the battery-life figures after it', () => {
    const box = `{{Infobox camera|type=x|battery=LP-E6NH, LP-E6N, LP-E6;<br>320 shots (EVF)<br>490 shots (LCD)}}`
    expect(extractSpecs(box).specs.find((s) => s.label === 'Battery')!.value).toBe('LP-E6NH, LP-E6N, LP-E6')
  })
  it('gives no specs for other kinds of page, so wrong specs are never shown', () => {
    const drone = `{{Infobox aircraft|name=Mavic|aircraft_type=Unmanned|manufacturer=DJI}}`
    expect(extractSpecs(drone)).toEqual({ kind: 'aircraft', specs: [] })
    expect(extractSpecs('{{infobox company|name=Manfrotto}}').specs).toEqual([])
    expect(extractSpecs('just text')).toEqual({ kind: '', specs: [] })
  })
  it('copes with an unclosed infobox', () => {
    expect(parseInfobox('{{Infobox camera|a=b')).toBeNull()
  })
})
