import { beforeEach, describe, expect, it } from 'vitest'
import { readJSON, remove, writeJSON } from './local'

describe('local storage wrapper', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('writes and reads back JSON values', () => {
    writeJSON('k', { a: 1, b: ['x'] })
    expect(readJSON('k', null)).toEqual({ a: 1, b: ['x'] })
  })

  it('returns the fallback when a key is missing', () => {
    expect(readJSON('missing', { fallback: true })).toEqual({ fallback: true })
  })

  it('returns the fallback when stored JSON is corrupt', () => {
    localStorage.setItem('bad', '{not json')
    expect(readJSON('bad', 42)).toBe(42)
  })

  it('removes a key', () => {
    writeJSON('k', 1)
    remove('k')
    expect(readJSON('k', 'gone')).toBe('gone')
  })
})
