import { describe, expect, it } from 'vitest'
import { EVIDENCE_RULES } from '../src/evidence.ts'

describe('evidence base（循证知识库）', () => {
  it('14 条规则，字段齐全', () => {
    expect(EVIDENCE_RULES.length).toBe(14)
    for (const r of EVIDENCE_RULES) {
      expect(r.id).toBeTruthy()
      expect(r.dimension).toBeTruthy()
      expect(r.recommendation).toBeTruthy()
      expect(r.strength).toBeTruthy()
      expect(r.source).toBeTruthy()
    }
  })

  it('5 个维度都有覆盖', () => {
    const dims = new Set(EVIDENCE_RULES.map(r => r.dimension))
    expect([...dims].sort()).toEqual(['exercise', 'habit', 'hydration', 'nutrition', 'sleep'])
  })

  it('id 唯一', () => {
    const ids = EVIDENCE_RULES.map(r => r.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('证据弱的规则不宣称功效（weak 规则推荐文本含「不宣称」或「习惯锚点」）', () => {
    const weak = EVIDENCE_RULES.filter(r => r.strength === 'weak')
    for (const r of weak) {
      expect(r.recommendation).toMatch(/不宣称|习惯锚点|仅作/)
    }
  })

  it('关键文献在引用里', () => {
    const allSources = EVIDENCE_RULES.map(r => r.source).join(' ')
    expect(allSources).toContain('Lally')
    expect(allSources).toContain('Hirshkowitz')
    expect(allSources).toContain('WHO 2020')
    expect(allSources).toContain('NASEM')
    expect(allSources).toContain('EFSA')
  })
})
