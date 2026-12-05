import { ConfigUtils } from '../../src/utils/config'

const defaults = { value: null, isReversed: false, isNatural: false, isIgnoreCase: false, deepLevel: 1 }

describe('ConfigUtils.parseAnnotation', () => {
  it.each([
    ['', {}],
    [':reversed', { isReversed: true }],
    [':natural', { isNatural: true }],
    [':ignore-case', { isIgnoreCase: true }],
    [':deep', { deepLevel: Number.MAX_SAFE_INTEGER }],
    [':deep(3)', { deepLevel: 3 }],
    [':deep(0)', { deepLevel: 0 }],
    [':reversed:natural:ignore-case:deep(2)', { isReversed: true, isNatural: true, isIgnoreCase: true, deepLevel: 2 }],
    [':deep(2):reversed', { isReversed: true, deepLevel: 2 }],
    ['(yyyy-MM-dd)', { value: 'yyyy-MM-dd' }],
    ["(yyyy-MM-dd'T'HH:mm:ss.SSS'Z')", { value: "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'" }],
    ['(EEE, dd MMM yyyy)', { value: 'EEE, dd MMM yyyy' }],
    [' (yyyy)', { value: 'yyyy' }],
    ['(by=id):reversed', { value: 'by=id', isReversed: true }],
    ['(by=user.name):natural:ignore-case', { value: 'by=user.name', isNatural: true, isIgnoreCase: true }],
    // Options end at the first space, so a note after them is not read as options
    [':reversed keep this list sorted', { isReversed: true }],
    [':reversed note:natural', { isReversed: true }],
    [' natural', {}],
    // A space may come before the options
    [' :reversed', { isReversed: true }],
    ['(by=id) :natural note', { value: 'by=id', isNatural: true }],
    // Only whole option names count
    [':reversedx', {}],
    [':deeper', {}],
    [':deep(x)', {}],
    [':unknown', {}],
    // An unclosed value is not a value
    ['(yyyy', {}],
  ])('reads %j', (rest, expected) => {
    expect(ConfigUtils.parseAnnotation(rest)).toEqual({ ...defaults, ...expected })
  })
})
