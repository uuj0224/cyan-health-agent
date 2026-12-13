# Cyan 健康管家（cyan-health-agent）

基于 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 构建的个人健康作息 Agent。

> **核心闭环**：记画像 → 循证规划作息 → 定时提醒 → 对话中更新画像（需确认）→ 动态重规划

## 项目简介

Cyan 是一个健康作息助手：它记住用户的基础信息（身份、年龄、喜好、身体状况），用**有论文支撑**的方法规划作息并按时提醒，并在日常对话中持续收集、更新用户信息，实时调整规划。

本项目 fork 自 DeepSeek 开源的 Agent 运行时框架 `deepseek-harness`（`dsh`），在其「一切皆插件」架构上定制了 `dsh-health-agent` 插件，并做了浅绿色主题与品牌定制。模型使用 DeepSeek V4 官方 API。

## 功能特性

| 模块 | 说明 |
|---|---|
| 🧠 画像记忆 | `profile_get` / `profile_set` 工具，本地 SQLite 持久化，信息收集**需用户确认后才写入** |
| 📚 循证知识库 | 睡眠 / 饮水 / 营养补充 / 运动 / 习惯 5 维度，14 条规则，逐条标注证据强度与引用 |
| ⏰ 定时提醒 | 复用 dsh `schedule`（RFC 5545 重复规则），提醒文案附循证依据 |
| 🔄 动态重规划 | 画像或反馈变化时，自动调整作息计划与提醒 |
| 🎨 定制界面 | 浅绿色主题、无 dsh 标识、对话自我介绍「Cyan，你的健康管家」 |

## 与原版（deepseek-harness）的差异

- **新增插件**：`packages/experimental/dsh-health-agent/`（画像记忆 + 循证知识库 + 规划 + 提醒编排）
- **主题定制**：`packages/client/ui-theme/src/styles/design-platform.css` 末尾追加浅绿色主题覆盖段
- **品牌定制**：`ui-brand-official` 插件 disable，左上角标识改为 Cyan

## 快速开始

### 环境要求

- Node.js `^24.22.3`（或 `>=26.13.1`）
- pnpm `11.28.5`（精确匹配仓库 `packageManager`）

### 运行

```bash
git clone https://github.com/uuj0224/cyan-health-agent.git
cd cyan-health-agent
pnpm install
pnpm run build
pnpm dsh web --no-open
```

浏览器打开启动时打印的 `http://127.0.0.1:3080/?token=...`，在 **设置 → 模型** 配置 DeepSeek API key 即可对话。

## 循证依据（节选）

| 维度 | 结论 | 来源 |
|---|---|---|
| 睡眠 | 18–64 岁 7–9 小时/晚 | NSF 共识 Hirshkowitz et al. 2015 |
| 饮水 | 男 3.7L / 女 2.7L 总水 | NASEM 2005；EFSA 2010 |
| 鱼油 | 心血管高危人群获益明确，普通人群证据有限 | JAHA 2020 meta（13 RCTs，12.7 万人） |
| 习惯 | 相同情境重复，平均 66 天形成自动性 | Lally et al. 2010 |
| 运动 | 每周 150–300 分钟中等强度 | WHO 2020 |

## 目录结构

```
packages/experimental/dsh-health-agent/         # 核心插件
├── src/index.ts                                # 工具注册 + 系统提示词
├── package.json / tsconfig.json / tsdown.config.ts
packages/client/ui-theme/src/styles/design-platform.css  # 浅绿主题覆盖
packages/client/ui-sidebar/src/client/SidebarRoot.tsx      # Cyan 左上角标识
```

## 隐私

画像数据仅存本地（`~/.dsh/health-agent/profile.db`），不上传。涉及疾病、用药、补充剂剂量，一律建议咨询医生。

## 后期图景（端侧演进）

远期目标：让 Cyan 在端侧设备（如手表）独立运行。

- **基础**：`sdk-minimal` profile（dsh 的轻量组合包，不含 dsh-base），作为端侧最小运行时的参考起点。
- **两个核心挑战**：
  1. **常驻进程**——提醒依赖 host 进程常驻，关掉程序就不提醒；端侧需常驻服务。
  2. **本地推理**——端侧算力受限，需小模型 / 量化，而非云端 API。
- **路径**：先用 `sdk-minimal` 做轻量闭环验证 → 模型本地化（小模型/量化）→ 端侧常驻部署。

## License

[MIT](LICENSE)（继承自 deepseek-harness）
