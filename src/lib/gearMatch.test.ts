import { describe, expect, it } from 'vitest'
import { titleMatches } from './gearMatch'

describe('titleMatches', () => {
  it('accepts the exact product', () => {
    expect(titleMatches('Canon EOS R5', ['Canon', 'EOS', 'R5'])).toBe(true)
    expect(titleMatches('Nikon Z6II', ['Nikon', 'Z6II'])).toBe(true)
    expect(titleMatches('Sony α7 IV', ['Sony', 'α7', 'IV'])).toBe(true)
    expect(titleMatches('Sony FE 24-70mm F2.8 GM II', ['Sony', 'FE', '24-70mm', 'GM', 'II'])).toBe(true)
  })

  it('rejects a newer or older sibling (the bug that attached the R6 Mark III photo to the R6)', () => {
    expect(titleMatches('Canon EOS R6 Mark III', ['Canon', 'EOS', 'R6'])).toBe(false)
    expect(titleMatches('Canon EOS R6 Mark III', ['Canon', 'EOS', 'R6 Mark II'])).toBe(false)
    expect(titleMatches('Canon EOS R5 Mark II', ['Canon', 'EOS', 'R5'])).toBe(false)
    expect(titleMatches('Sony α7 III', ['Sony', 'α7', 'IV'])).toBe(false)
    expect(titleMatches('Sony FE 24-70mm F2.8 GM II', ['Sony', 'FE', '24-70mm', 'GM'])).toBe(false)
  })

  it('accepts the variant when the variant is what was asked for', () => {
    expect(titleMatches('Canon EOS R6 Mark II', ['Canon', 'EOS', 'R6', 'Mark II'])).toBe(true)
    expect(titleMatches('DJI Mini 3', ['DJI', 'Mini', '3'])).toBe(true)
  })

  it('rejects a different model that merely starts the same', () => {
    expect(titleMatches('Canon EOS R5', ['Canon', 'EOS', 'R'])).toBe(false)
    expect(titleMatches('Canon EOS R50', ['Canon', 'EOS', 'R5'])).toBe(false)
    expect(titleMatches('Nikon Z6', ['Nikon', 'Z6II'])).toBe(false)
  })

  it('does not match pages about a whole series or a different brand', () => {
    expect(titleMatches('Canon RF lens mount', ['Canon', 'RF', '24-70mm'])).toBe(false)
    expect(titleMatches('Sony Xperia 1 IV', ['Sony', 'α7', 'IV'])).toBe(false)
  })

  it('never matches when there is nothing to match', () => {
    expect(titleMatches('Canon EOS R5', [])).toBe(false)
    expect(titleMatches('', ['Canon'])).toBe(false)
  })

  it('treats "35 mm" and "35mm" as the same, as Wikipedia titles are inconsistent', () => {
    expect(titleMatches('Sigma 35 mm f/1.4 DG HSM lens', ['Sigma', '35mm', '1.4'])).toBe(true)
    expect(titleMatches('Nikon Nikkor Z 24-70 mm f/2.8 S', ['Nikon', 'Z', '24-70mm'])).toBe(true)
    expect(titleMatches('Sigma 50 mm f/1.4 DG HSM lens', ['Sigma', '35mm', '1.4'])).toBe(false)
  })

  it('does not accept a general family page when a specific lens was asked for', () => {
    expect(titleMatches('Canon EF 50mm lens', ['Canon', 'EF', '50mm', '1.8'])).toBe(false)
  })

  it('ignores punctuation, case and accents', () => {
    expect(titleMatches('CANON  eos-r5', ['canon', 'EOS', 'r5'])).toBe(true)
  })
})
