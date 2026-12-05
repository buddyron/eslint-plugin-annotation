import { compareStrings } from '../../src/utils/comparer'

const sortWith = (values: string[], isNatural: boolean, isIgnoreCase: boolean) =>
  [...values].sort((l, r) => compareStrings(l, r, { isNatural, isIgnoreCase }))

// A small fixed-seed generator, so a failure reproduces.
const makeRandom = (seed: number) => () => {
  seed = (seed * 1103515245 + 12345) % 2147483648
  return seed / 2147483648
}

const randomString = (random: () => number) => {
  const alphabet = ['a', 'B', 'b', 'A', '0', '1', '2', '9', '10', '007', '-', '_', 'é']
  return Array.from({ length: Math.floor(random() * 5) }, () => alphabet[Math.floor(random() * alphabet.length)]).join(
    '',
  )
}

describe('compareStrings', () => {
  it('orders by code unit by default', () => {
    expect(sortWith(['item10', 'item2', 'Item1', 'item1'], false, false)).toEqual(['Item1', 'item1', 'item10', 'item2'])
  })

  it('orders digit runs by number with natural', () => {
    expect(sortWith(['item10', 'item2', 'item1', 'item100', 'item20'], true, false)).toEqual([
      'item1',
      'item2',
      'item10',
      'item20',
      'item100',
    ])
    expect(sortWith(['v1.10.0', 'v1.9.2', 'v1.9.10', 'v1.2.0'], true, false)).toEqual([
      'v1.2.0',
      'v1.9.2',
      'v1.9.10',
      'v1.10.0',
    ])
  })

  it('compares numbers past Number.MAX_SAFE_INTEGER exactly with natural', () => {
    expect(sortWith(['a18446744073709551617', 'a18446744073709551616', 'a9'], true, false)).toEqual([
      'a9',
      'a18446744073709551616',
      'a18446744073709551617',
    ])
  })

  it('puts a shorter prefix first and breaks a leading-zero tie by text with natural', () => {
    expect(sortWith(['a1b', 'a', 'a1'], true, false)).toEqual(['a', 'a1', 'a1b'])
    expect(sortWith(['a1', 'a01', 'a001'], true, false)).toEqual(['a001', 'a01', 'a1'])
  })

  it('ignores case with ignore-case and keeps equal names in their order', () => {
    expect(sortWith(['b', 'A', 'a', 'B', 'c'], false, true)).toEqual(['A', 'a', 'b', 'B', 'c'])
    expect(sortWith(['Item10', 'item2', 'ITEM1'], true, true)).toEqual(['ITEM1', 'item2', 'Item10'])
  })

  it.each([
    [false, false],
    [true, false],
    [false, true],
    [true, true],
  ])('is a consistent order (natural %s, ignore-case %s)', (isNatural, isIgnoreCase) => {
    const random = makeRandom(42)
    const values = Array.from({ length: 60 }, () => randomString(random))
    const compare = (l: string, r: string) => Math.sign(compareStrings(l, r, { isNatural, isIgnoreCase }))

    for (const a of values) {
      expect(compare(a, a)).toBe(0)
      for (const b of values) {
        expect(compare(a, b)).toBe(-compare(b, a) || 0)
        for (const c of values) {
          if (compare(a, b) <= 0 && compare(b, c) <= 0) {
            expect(compare(a, c)).toBeLessThanOrEqual(0)
          }
        }
      }
    }
  })
})
