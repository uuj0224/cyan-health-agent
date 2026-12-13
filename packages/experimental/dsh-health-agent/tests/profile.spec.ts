import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

// 隔离测试：把画像库指到临时目录，不碰真实 ~/.dsh
beforeAll(() => {
  process.env.DSH_HOME = mkdtempSync(join(tmpdir(), 'health-agent-test-'))
})

import { profilePropose, profileConfirm, profileGet, habitLog, habitStats } from '../src/profile.ts'

describe('profile propose/confirm（确认硬约束）', () => {
  it('propose 写入 confirmed=0，get 读不到（待确认不参与规划）', () => {
    profilePropose('age', '20', 'identity')
    expect(profileGet()).not.toContain('age')
  })

  it('confirm 后 get 能读到', () => {
    profileConfirm('age')
    expect(profileGet()).toContain('age')
    expect(profileGet()).toContain('20')
  })

  it('propose 覆盖已有值时回到待确认', () => {
    profileConfirm('age') // 先确认
    profilePropose('age', '21', 'identity') // 再提出新值
    expect(profileGet()).not.toContain('age') // 重新待确认
  })

  it('confirm 不存在的 key 返回未找到', () => {
    expect(profileConfirm('nonexistent')).toContain('未找到')
  })
})

describe('habit 打卡', () => {
  it('log 后 stats 统计正确', () => {
    habitLog('晨起喝水', true)
    const s = JSON.parse(habitStats('晨起喝水'))
    expect(s.total_done).toBe(1)
    expect(s.streak_days).toBe(1)
    expect(s.recent.length).toBe(1)
  })

  it('done=false 不计入完成', () => {
    habitLog('晨起喝水', false)
    const s = JSON.parse(habitStats('晨起喝水'))
    expect(s.total_done).toBe(1) // 只有之前那次 true
  })
})
