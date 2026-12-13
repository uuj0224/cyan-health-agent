import type { Context } from '@deepseek-ai/cordis'
import { defineTool } from '@deepseek-ai/dsh-tools'
import '@deepseek-ai/dsh-system-prompt'
import { profileGet, profilePropose, profileConfirm, habitLog, habitStats } from './profile.ts'
import { buildSystemPrompt } from './system-prompt.ts'

export const name = 'health-agent'
export const inject = ['tools', 'systemPrompt']

const stringOut = { schema: { type: 'string' } as const, render: (_a: unknown, v: string) => [{ type: 'text' as const, text: v }] }

export function apply(ctx: Context) {
  ctx.tools.register(defineTool({
    name: 'profile_get',
    description: '读取已确认的用户画像（仅 confirmed=1）。',
    parameters: {
      category: { type: 'string', description: '可选，按分类筛选：identity / health / preferences / schedule' },
    },
    output: stringOut,
    async execute(args) { return profileGet(args.category) },
  }))

  ctx.tools.register(defineTool({
    name: 'profile_propose',
    description: '提出一条画像更新（写入 confirmed=0 待确认，不参与规划）。发现任何新信息先调这个。',
    parameters: {
      key: { type: 'string', required: true, description: '字段名，如 age / gender / wake_time / supplements' },
      value: { type: 'string', required: true, description: '字段值（纯文本或 JSON 字符串）' },
      category: { type: 'string', required: true, description: '分类：identity / health / preferences / schedule' },
      source: { type: 'string', description: '来源说明（可选）' },
    },
    output: stringOut,
    async execute(args) { return profilePropose(args.key, args.value, args.category, args.source) },
  }))

  ctx.tools.register(defineTool({
    name: 'profile_confirm',
    description: '用户确认后，把某条待确认画像置为生效（confirmed=1）。仅在用户明确同意后调用。',
    parameters: {
      key: { type: 'string', required: true, description: '要确认的字段名' },
    },
    output: stringOut,
    async execute(args) { return profileConfirm(args.key) },
  }))

  ctx.tools.register(defineTool({
    name: 'habit_log',
    description: '记录一次习惯打卡（完成/未完成）。提醒用户后可按其反馈调用。',
    parameters: {
      habit_name: { type: 'string', required: true, description: '习惯名，如 晨起喝水 / 随餐鱼油' },
      done: { type: 'boolean', required: true, description: '是否完成' },
      note: { type: 'string', description: '备注（可选）' },
    },
    output: stringOut,
    async execute(args) { return habitLog(args.habit_name, args.done, args.note) },
  }))

  ctx.tools.register(defineTool({
    name: 'habit_stats',
    description: '查询习惯打卡统计（总完成次数、连续天数、最近记录）。',
    parameters: {
      habit_name: { type: 'string', description: '可选，指定习惯；省略查全部' },
    },
    output: stringOut,
    async execute(args) { return habitStats(args.habit_name) },
  }))

  ctx.systemPrompt.section({
    name: 'health-agent:instructions',
    order: 100,
    text: buildSystemPrompt(),
    interpolate: false,
    retirement: '健康作息助手的指令已移除。',
  })
}
