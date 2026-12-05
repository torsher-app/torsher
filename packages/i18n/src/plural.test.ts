import { describe, expect, it } from 'vitest'
import { pluralRules } from './plural.ts'

describe('русские формы', () => {
  const rule = pluralRules.ru_RU!

  it.each([
    [1, 0],
    [21, 0],
    [2, 1],
    [4, 1],
    [23, 1],
    [0, 2],
    [5, 2],
    [11, 2],
    [12, 2],
    [14, 2],
    [111, 2],
  ])('%i → форма %i', (count, form) => {
    expect(rule(count, 3)).toBe(form)
  })
})

describe('китайские формы', () => {
  const rule = pluralRules.zh_CN!

  it.each([0, 1, 2, 5, 11, 100])('%i → единственная форма', (count) => {
    expect(rule(count, 1)).toBe(0)
    expect(rule(count, 2)).toBe(0)
  })
})
