/** Human-friendly relative/absolute time formatting for the Chinese UI. */

const DATE_FMT = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatTimestamp(ms: number): string {
  return DATE_FMT.format(new Date(ms))
}

/** e.g. "刚刚", "3 分钟前", "2 小时前", otherwise an absolute date. */
export function formatRelative(ms: number, now: number = Date.now()): string {
  const diff = now - ms
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour

  if (diff < minute) return '刚刚'
  if (diff < hour) return `${Math.floor(diff / minute)} 分钟前`
  if (diff < day) return `${Math.floor(diff / hour)} 小时前`
  if (diff < 2 * day) return '昨天'
  return formatTimestamp(ms)
}
