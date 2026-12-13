import { DatabaseSync } from 'node:sqlite'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { mkdirSync } from 'node:fs'

function dbDir(): string {
  return join(process.env.DSH_HOME ?? join(homedir(), '.dsh'), 'health-agent')
}

export function openDb(): DatabaseSync {
  mkdirSync(dbDir(), { recursive: true })
  const db = new DatabaseSync(join(dbDir(), 'profile.db'))
  db.exec(`
    CREATE TABLE IF NOT EXISTS profile (
      key        TEXT PRIMARY KEY,
      value      TEXT NOT NULL,
      category   TEXT NOT NULL,
      confirmed  INTEGER NOT NULL DEFAULT 0,
      source     TEXT,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS habit_log (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      habit_name TEXT NOT NULL,
      done       INTEGER NOT NULL,
      date       TEXT NOT NULL,
      note       TEXT,
      created_at TEXT NOT NULL
    );
  `)
  return db
}

function now(): string {
  return new Date().toISOString()
}

function localDate(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** 读取已确认（confirmed=1）的画像。 */
export function profileGet(category?: string): string {
  const db = openDb()
  try {
    const rows = category
      ? db.prepare('SELECT key, value, category, updated_at FROM profile WHERE category = ? AND confirmed = 1 ORDER BY key').all(category)
      : db.prepare('SELECT key, value, category, updated_at FROM profile WHERE confirmed = 1 ORDER BY key').all()
    return JSON.stringify(rows, null, 2)
  } finally {
    db.close()
  }
}

/** 提出一条画像更新，写入 confirmed=0（待用户确认，不参与规划）。 */
export function profilePropose(key: string, value: string, category: string, source?: string): string {
  const db = openDb()
  try {
    db.prepare(`
      INSERT INTO profile (key, value, category, confirmed, source, updated_at)
      VALUES (?, ?, ?, 0, ?, ?)
      ON CONFLICT(key) DO UPDATE SET
        value = excluded.value, category = excluded.category, confirmed = 0,
        source = excluded.source, updated_at = excluded.updated_at
    `).run(key, value, category, source ?? null, now())
    return `已记录待确认画像：${key} = ${value}（分类：${category}）。请向用户确认后再调用 profile_confirm。`
  } finally {
    db.close()
  }
}

/** 用户确认后，把某条画像置为 confirmed=1。 */
export function profileConfirm(key: string): string {
  const db = openDb()
  try {
    const r = db.prepare('UPDATE profile SET confirmed = 1, updated_at = ? WHERE key = ?').run(now(), key)
    if (r.changes === 0) return `未找到待确认画像：${key}`
    return `已确认画像：${key} 生效。`
  } finally {
    db.close()
  }
}

/** 记录一次习惯打卡。 */
export function habitLog(habitName: string, done: boolean, note?: string): string {
  const db = openDb()
  try {
    db.prepare('INSERT INTO habit_log (habit_name, done, date, note, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(habitName, done ? 1 : 0, localDate(), note ?? null, now())
    return `已记录：${habitName} ${done ? '完成' : '未完成'}（${localDate()}）`
  } finally {
    db.close()
  }
}

/** 查询习惯打卡统计（总完成次数 + 连续天数 + 最近记录）。 */
export function habitStats(habitName?: string): string {
  const db = openDb()
  try {
    const total = habitName
      ? (db.prepare('SELECT COUNT(*) AS n FROM habit_log WHERE habit_name = ? AND done = 1').get(habitName) as { n: number }).n
      : (db.prepare('SELECT COUNT(*) AS n FROM habit_log WHERE done = 1').get() as { n: number }).n

    const dates = habitName
      ? db.prepare('SELECT DISTINCT date FROM habit_log WHERE habit_name = ? AND done = 1 ORDER BY date DESC').all(habitName) as { date: string }[]
      : db.prepare('SELECT DISTINCT date FROM habit_log WHERE done = 1 ORDER BY date DESC').all() as { date: string }[]

    let streak = 0
    let prev: number | null = null
    for (const r of dates) {
      const t = new Date(`${r.date}T00:00:00`).getTime()
      if (prev === null) { streak = 1; prev = t; continue }
      if (prev - t === 86400000) { streak++; prev = t } else break
    }

    const recent = habitName
      ? db.prepare('SELECT habit_name, done, date, note FROM habit_log WHERE habit_name = ? ORDER BY date DESC, id DESC LIMIT 5').all(habitName)
      : db.prepare('SELECT habit_name, done, date, note FROM habit_log ORDER BY date DESC, id DESC LIMIT 5').all()

    return JSON.stringify({ total_done: total, streak_days: streak, recent }, null, 2)
  } finally {
    db.close()
  }
}
