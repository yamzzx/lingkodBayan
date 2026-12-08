import { useMemo } from 'react'
import { type AdminDashboardData, type ActivityCategory } from '../../lib/supabase'

const categories: ActivityCategory[] = [
  'Donation Drives',
  'Community Service',
  'Outreach Program',
  'Educational service',
  'Offered Service',
  'Volunteer',
  'Food',
  'Clothing',
  'Medical',
  'Transport',
  'Evacuation',
  'Community',
]

function DonationTrendChart({ contributions }: { contributions: AdminDashboardData['contributions'] }) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date()
    date.setHours(0, 0, 0, 0)
    date.setDate(date.getDate() - (6 - index))
    const key = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
    const count = contributions.filter((item) => {
      const created = new Date(item.created_at)
      return (
        created.getFullYear() === date.getFullYear() &&
        created.getMonth() === date.getMonth() &&
        created.getDate() === date.getDate()
      )
    }).length
    return { key, date, count }
  })
  const width = 600
  const height = 260
  const left = 48
  const right = 12
  const top = 18
  const bottom = 38
  const maxCount = Math.max(4, Math.ceil(Math.max(...days.map((day) => day.count)) / 4) * 4)
  const points = days.map((day, index) => ({
    x: left + (index * (width - left - right)) / (days.length - 1),
    y: height - bottom - (day.count / maxCount) * (height - top - bottom),
  }))
  const line = points.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`
    const previous = points[index - 1]
    const midpoint = (previous.x + point.x) / 2
    return `${path} C ${midpoint} ${previous.y}, ${midpoint} ${point.y}, ${point.x} ${point.y}`
  }, '')
  const baseline = height - bottom
  const area = `${line} L ${points[points.length - 1].x} ${baseline} L ${points[0].x} ${baseline} Z`
  const total = days.reduce((sum, day) => sum + day.count, 0)

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 text-slate-700 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-slate-500">Pledge activity</p>
          <h3 className="mt-1 text-xl font-extrabold text-slate-900">Pledges over time</h3>
          <p className="mt-1 text-sm text-slate-500">Daily pledges received over the last seven days.</p>
        </div>
        <p className="rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold text-[#102847]">
          {total} {total === 1 ? 'pledge' : 'pledges'}
        </p>
      </div>
      <div className="mt-5 rounded-2xl bg-slate-50 px-2 pb-2 pt-3 sm:px-4">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Pledges over the last seven days: ${days.map((day) => `${day.date.toLocaleDateString(undefined, { weekday: 'long' })}, ${day.count}`).join('; ')}`}
          className="h-72 w-full sm:h-80"
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <linearGradient id="pledge-trend-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#2563a8" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#2563a8" stopOpacity="0.015" />
            </linearGradient>
          </defs>
          {[0, 1, 2, 3, 4].map((tick) => {
            const value = (maxCount * (4 - tick)) / 4
            const y = top + (tick * (height - top - bottom)) / 4
            return (
              <g key={tick}>
                <line x1={left} x2={width - right} y1={y} y2={y} stroke="#dfe6ef" strokeDasharray="4 6" />
                <text x={left - 10} y={y + 4} textAnchor="end" fill="#64748b" fontSize="11">
                  {Math.round(value)}
                </text>
              </g>
            )
          })}
          <path d={area} fill="url(#pledge-trend-fill)" />
          <path
            d={line}
            fill="none"
            stroke="#2563a8"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {points.map((point, index) => (
            <g key={days[index].key}>
              <circle cx={point.x} cy={point.y} r="5" fill="white" stroke="#2563a8" strokeWidth="3">
                <title>
                  {days[index].date.toLocaleDateString(undefined, {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                  })}
                  : {days[index].count} pledges
                </title>
              </circle>
              <text x={point.x} y={height - 12} textAnchor="middle" fill="#64748b" fontSize="11">
                {days[index].date.toLocaleDateString(undefined, { weekday: 'short' })}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </section>
  )
}
export function Overview({ data }: { data: AdminDashboardData }) {
  const causeCounts = useMemo(
    () =>
      categories.map((category) => ({
        category,
        count: data.activities.filter((activity) => activity.category === category).length,
      })),
    [data.activities],
  )
  const activeCauses = causeCounts.filter((item) => item.count > 0)
  const maxCauseCount = Math.max(1, ...activeCauses.map((item) => item.count))
  const stats = [
    ['Active activities', data.activities.filter((item) => item.is_active !== false).length],
    ['Volunteer registrations', data.signups.length],
    ['Open requests', data.requests.filter((item) => item.status === 'Open').length],
    ['Supply units available', data.supplies.reduce((total, item) => total + item.quantity, 0)],
  ] as const

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2 sm:gap-3 xl:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">
            <p className="break-words text-xs font-semibold text-slate-500 sm:text-sm">{label}</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#102847] sm:text-3xl">{value}</p>
          </div>
        ))}
      </div>
      <div className="space-y-5">
        <section className="rounded-3xl border border-slate-200 bg-white p-4 text-slate-700 shadow-sm sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[.14em] text-slate-500">Cause distribution</p>
          <h3 className="mt-1 text-xl font-extrabold text-slate-900">Activities by cause</h3>
          <p className="mt-1 text-sm text-slate-500">
            Compare the number of community activities in each area.
          </p>
          {activeCauses.length ? (
            <div
              role="img"
              aria-label={`Activities by cause: ${activeCauses.map(({ category, count }) => `${category}, ${count}`).join('; ')}`}
              className="mt-5 space-y-4 rounded-2xl bg-slate-50 p-4 sm:space-y-5 sm:p-6"
            >
              {activeCauses.map(({ category, count }) => (
                <div key={category} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 sm:grid-cols-[minmax(12rem,15rem)_minmax(0,1fr)_2rem] sm:gap-x-5">
                  <span className="text-sm font-semibold text-slate-700 sm:text-base">{category}</span>
                  <div
                    className="col-span-2 h-5 overflow-hidden rounded-full bg-slate-200 sm:col-span-1 sm:h-6"
                    aria-hidden="true"
                  >
                    <div
                      className={`h-full rounded-full ${count === maxCauseCount ? 'bg-[#f5b33d]' : 'bg-[#102847]'}`}
                      style={{ width: `${Math.max(5, (count / maxCauseCount) * 100)}%` }}
                    />
                  </div>
                  <span className="row-start-1 col-start-2 text-right text-base font-extrabold tabular-nums text-[#102847] sm:row-auto sm:col-auto sm:text-left">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-2xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
              No activities to chart yet.
            </p>
          )}
        </section>
        <DonationTrendChart contributions={data.contributions} />
      </div>
    </div>
  )
}
