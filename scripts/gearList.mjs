// The gear we want photos and specs for. `must` are words that have to appear in the Wikipedia
// page title, so "Sony α7 IV" can never be matched to "Sony α7 III" or to a whole product series.
// Add models here and re-run `npm run catalog`; finished items are not downloaded again.
//   category values must match ITEM_CATEGORIES in src/types.ts
const cam = (brand, model, must = [brand, model]) => ({
  id: slug(`${brand}-${model}`), brand, model, name: `${brand} ${model}`, category: 'Camera body',
  query: `${brand} ${model}`, must: must.flatMap((m) => m.split(/\s+/)),
})
const lens = (brand, model, query, must) => ({
  id: slug(`${brand}-${model}`), brand, model, name: `${brand} ${model}`, category: 'Lens',
  query, must: must.flatMap((m) => m.split(/\s+/)),
})
const other = (category, brand, model, must) => ({
  id: slug(`${brand}-${model}`), brand, model, name: `${brand} ${model}`, category,
  query: `${brand} ${model}`, must: (must ?? [brand, model]).flatMap((m) => m.split(/\s+/)),
})
function slug(s) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export const GEAR = [
  // Cameras
  cam('Canon', 'EOS R5'), cam('Canon', 'EOS R6'), cam('Canon', 'EOS R6 Mark II'), cam('Canon', 'EOS R3'),
  cam('Canon', 'EOS R'), cam('Canon', 'EOS 5D Mark IV'), cam('Canon', 'EOS 90D'),
  cam('Nikon', 'Z6 II', ['Nikon', 'Z6II']), cam('Nikon', 'Z7 II', ['Nikon', 'Z7II']), cam('Nikon', 'Z9'),
  cam('Nikon', 'D850'), cam('Nikon', 'Z fc', ['Nikon', 'Zfc']),
  cam('Sony', 'A7 IV', ['Sony', 'α7', 'IV']), cam('Sony', 'A7R V', ['Sony', 'α7R', 'V']),
  { ...cam('Sony', 'A7S III', ['Sony', 'α7S', 'III']), query: 'Sony α7S III' }, cam('Sony', 'A1', ['Sony', 'α1']),
  { ...cam('Sony', 'A9 II', ['Sony', 'α9', 'II']), query: 'Sony α9 II' },
  cam('Fujifilm', 'X-T4'), cam('Fujifilm', 'X100V'), cam('Fujifilm', 'GFX 100S'),
  cam('Panasonic', 'Lumix S5', ['Panasonic', 'S5']), cam('Panasonic', 'Lumix GH5', ['Panasonic', 'GH5']),
  cam('Leica', 'Q2'), cam('Olympus', 'OM-D E-M1 Mark III', ['Olympus', 'E-M1', 'Mark', 'III']),
  // Lenses
  lens('Sony', 'FE 24-70mm F2.8 GM II', 'Sony FE 24-70mm F2.8 GM II', ['Sony', 'FE', '24-70mm', 'GM', 'II']),
  lens('Sony', 'FE 16-35mm F2.8 GM', 'Sony FE 16-35mm F2.8 GM', ['Sony', 'FE', '16-35mm', 'GM']),
  lens('Sony', 'FE 70-200mm F2.8 GM OSS', 'Sony FE 70-200mm F2.8 GM OSS', ['Sony', 'FE', '70-200mm', 'GM']),
  lens('Canon', 'RF 70-200mm f/2.8L IS USM', 'Canon RF 70-200mm f/2.8L IS USM', ['Canon', 'RF', '70-200mm']),
  lens('Canon', 'RF 24-70mm f/2.8L IS USM', 'Canon RF 24-70mm f/2.8L IS USM', ['Canon', 'RF', '24-70mm']),
  lens('Canon', 'EF 50mm f/1.8 STM', 'Canon EF 50mm f/1.8 STM', ['Canon', 'EF', '50mm', '1.8']),
  lens('Nikon', 'Nikkor Z 24-70mm f/2.8 S', 'Nikon Nikkor Z 24-70mm f/2.8 S', ['Nikon', 'Z', '24-70mm']),
  lens('Sigma', '35mm F1.4 DG HSM Art', 'Sigma 35mm F1.4 DG HSM Art', ['Sigma', '35mm', '1.4']),
  // Lighting, drones, supports and bags. Wikipedia rarely has pages for these specific products,
  // so most will come back unmatched. They are kept so the catalog says so honestly.
  other('Flash / strobe', 'Godox', 'AD600'), other('Flash / strobe', 'Profoto', 'B10'),
  other('Flash / strobe', 'Godox', 'V1'), other('Flash / strobe', 'Canon', 'Speedlite 600EX II-RT', ['Canon', 'Speedlite', '600EX']),
  other('Drone', 'DJI', 'Mavic 3'), other('Drone', 'DJI', 'Mini 3'), other('Drone', 'DJI', 'Air 2S'),
  other('Tripod / support', 'Manfrotto', '055'), other('Tripod / support', 'Peak Design', 'Travel Tripod'),
  other('Bag / case', 'Peak Design', 'Everyday Backpack'),
]
