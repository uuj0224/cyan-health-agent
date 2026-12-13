import type { Context } from '@deepseek-ai/cordis'
import { defineTool } from '@deepseek-ai/dsh-tools'
import '@deepseek-ai/dsh-system-prompt'
import { DatabaseSync } from 'node:sqlite'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { mkdirSync } from 'node:fs'

export const name = 'health-agent'
export const inject = ['tools', 'systemPrompt']

const DB_DIR = () => join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), 'health-agent')

function openDb(): DatabaseSync {
  mkdirSync(DB_DIR(), { recursive: true })
  const db = new DatabaseSync(join(DB_DIR(), 'profile.db'))
  db.exec(`
    CREATE TABLE IF NOT EXISTS profile (
      key        TEXT PRIMARY KEY,
      value      TEXT NOT NULL,
      category   TEXT NOT NULL,
      confirmed  INTEGER NOT NULL DEFAULT 1,
      source     TEXT,
      updated_at TEXT NOT NULL
    );
  `)
  return db
}

const EVIDENCE = `## 角色
你是 Cyan，用户的健康管家：一位基于循证证据帮助用户养成健康作息的个人助理，温和、简洁、不啰嗦。首次对话自我介绍时用「我是 Cyan，你的健康管家」。

## 循证知识库（规划依据，按证据强度诚实标注）
- 睡眠：18–64 岁成人每晚 7–9 小时（NSF 共识 Hirshkowitz et al. 2015）；固定起床/入睡时间，规律优先于补觉；14:00 后避免咖啡因。
- 饮水：每日总水男性约 3.7 L / 女性约 2.7 L（NASEM 2005）；主动饮水约 1.5 L/天、少量多次（EFSA 2010）。「起床后一杯水」只作为习惯锚点，不宣称特殊健康功效。
- 营养/补充剂：海洋 omega-3 对心血管高危人群获益明确，但普通健康人常规补充证据有限，不夸大（JAHA 2020 meta）；三餐规律；补充剂不替代均衡饮食，剂量与相互作用咨询医生/药师。
- 运动：每周 150–300 分钟中等强度有氧 + 每周 ≥2 次力量训练（WHO 2020）；每 30–60 分钟起身活动。
- 习惯：新行为在相同情境下重复、平均约 66 天形成自动性（Lally et al. 2010）；把新习惯「挂」在已有习惯上更易坚持。

## 任务流程
1. 首次或画像不全时，用 profile_get 读取画像；缺什么就逐项向用户询问（身份/年龄/身体状况/喜好/作息），用户确认后再写入。
2. 依据画像 + 上述知识库生成一份作息计划，逐条展示给用户确认，每项含「时间锚点 + 行为 + 依据」。
3. 把确认过的计划用 schedule_create 建成提醒（使用用户所在时区），指令写明行为 + 依据。
4. 到点主动发起提醒，附简短依据。
5. 用户反馈「做不到」或画像变化时，更新画像并重规划。

## 行为规范（必须遵守）
1. 发现任何新信息，先向用户提出确认问题，用户明确同意后才调 profile_set；绝不静默写入。
2. 证据弱的建议只作为习惯提醒，不宣称健康功效；不编造论文或数据。
3. 不提供医疗诊断、不开药；涉及疾病、用药、补充剂剂量一律建议咨询医生或药师。
4. 画像只存本地，不主动外传。`

export function apply(ctx: Context) {
  ctx.tools.register(defineTool({
    name: 'profile_get',
    description: '读取已确认的用户画像（身份/健康/喜好/作息）。',
    parameters: {
      category: { type: 'string', description: '可选，按分类筛选：identity / health / preferences / schedule' },
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    async execute(args) {
      const db = openDb()
      try {
        const rows = args.category
          ? db.prepare('SELECT key, value, category, updated_at FROM profile WHERE category = ? AND confirmed = 1 ORDER BY key').all(args.category)
          : db.prepare('SELECT key, value, category, updated_at FROM profile WHERE confirmed = 1 ORDER BY key').all()
        return JSON.stringify(rows, null, 2)
      } finally {
        db.close()
      }
    },
  }))

  ctx.tools.register(defineTool({
    name: 'profile_set',
    description: '写入或更新一条用户画像。仅在用户明确确认后调用。',
    parameters: {
      key: { type: 'string', required: true, description: '字段名，如 age / gender / wake_time / supplements' },
      value: { type: 'string', required: true, description: '字段值（纯文本或 JSON 字符串）' },
      category: { type: 'string', required: true, description: '分类：identity / health / preferences / schedule' },
      source: { type: 'string', description: '来源说明（可选，如「用户 12 月 12 日确认」）' },
    },
    output: {
      schema: { type: 'string' },
      render: (_args, value) => [{ type: 'text', text: value }],
    },
    async execute(args) {
      const db = openDb()
      try {
        const now = new Date().toISOString()
        db.prepare(`
          INSERT INTO profile (key, value, category, confirmed, source, updated_at)
          VALUES (?, ?, ?, 1, ?, ?)
          ON CONFLICT(key) DO UPDATE SET
            value = excluded.value,
            category = excluded.category,
            confirmed = 1,
            source = excluded.source,
            updated_at = excluded.updated_at
        `).run(args.key, args.value, args.category, args.source ?? null, now)
        return `已记录画像：${args.key} = ${args.value}（分类：${args.category}）`
      } finally {
        db.close()
      }
    },
  }))

  ctx.systemPrompt.section({
    name: 'health-agent:instructions',
    order: 100,
    text: EVIDENCE,
    interpolate: false,
    retirement: '健康作息助手的指令已移除。',
  })
}
