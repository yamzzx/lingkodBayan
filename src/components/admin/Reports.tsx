import type { AdminDashboardData } from '../../lib/supabase'
import { exportReportCsv, exportReportPdf } from './reportExport'

function forecastNextWeek(timestamps: string[]) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const counts = Array.from({ length: 14 }, () => 0)
  const recentRecords = timestamps.reduce((total, timestamp) => {
    const date = new Date(timestamp)
    date.setHours(0, 0, 0, 0)
    const daysAgo = Math.round((today.getTime() - date.getTime()) / 86_400_000)
    if (daysAgo < 0 || daysAgo >= counts.length) return total
    counts[counts.length - 1 - daysAgo] += 1
    return total + 1
  }, 0)

  if (recentRecords < 3) return null

  const meanX = (counts.length - 1) / 2
  const meanY = counts.reduce((sum, value) => sum + value, 0) / counts.length
  const covariance = counts.reduce((sum, value, index) => sum + (index - meanX) * (value - meanY), 0)
  const variance = counts.reduce((sum, _, index) => sum + (index - meanX) ** 2, 0)
  const slope = covariance / variance
  const intercept = meanY - slope * meanX
  const total = Array.from({ length: 7 }, (_, index) =>
    Math.max(0, intercept + slope * (counts.length + index)),
  ).reduce((sum, value) => sum + value, 0)

  return {
    total: Math.round(total),
    direction: slope > 0.08 ? 'Increasing' : slope < -0.08 ? 'Decreasing' : 'Steady',
  }
}

function Breakdown({ title, values }: { title: string; values: Array<[string, number]> }) {
  const maximum = Math.max(1, ...values.map(([, value]) => value))
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h3 className="font-bold text-slate-900">{title}</h3>
      <div className="mt-4 space-y-4">
        {values.map(([label, value]) => (
          <div key={label}>
            <div className="mb-1.5 flex justify-between gap-3 text-sm">
              <span className="text-slate-600">{label}</span>
              <span className="font-bold text-slate-800">{value}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#102847]"
                style={{ width: `${(value / maximum) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export function Reports({ data }: { data: AdminDashboardData }) {
  const requestsOpen = data.requests.filter((item) => item.status === 'Open').length
  const peopleNeedingHelp = data.requests.reduce((total, request) => total + request.people_count, 0)
  const donationsCompleted = data.contributions.filter((item) => item.status === 'Completed').length
  const volunteersAccepted = data.signups.filter((item) => item.status === 'Accepted').length
  const requestBreakdown = (['Transport', 'Evacuation'] as const).map((type) => [
    type,
    data.requests.filter((request) => request.request_type === type).length,
  ]) as Array<[string, number]>
  const donationTypes = [...new Set(data.contributions.map((item) => item.contribution_type))]
    .sort()
    .map((type) => [
      type,
      data.contributions.filter((item) => item.contribution_type === type).length,
    ]) as Array<[string, number]>
  const volunteerStatuses = [...new Set(data.signups.map((item) => item.status))]
    .sort()
    .map((status) => [status, data.signups.filter((item) => item.status === status).length]) as Array<
    [string, number]
  >
  const summary = [
    { label: 'Calls for help', value: data.requests.length, detail: `${requestsOpen} still open` },
    {
      label: 'People requesting help',
      value: peopleNeedingHelp,
      detail: 'Across all requests',
    },
    {
      label: 'Donation pledges',
      value: data.contributions.length,
      detail: `${donationsCompleted} completed`,
    },
    {
      label: 'Volunteer registrations',
      value: data.signups.length,
      detail: `${volunteersAccepted} accepted`,
    },
  ]
  const forecasts = [
    { label: 'Help requests', timestamps: data.requests.map((item) => item.created_at) },
    { label: 'Donation pledges', timestamps: data.contributions.map((item) => item.created_at) },
    { label: 'Volunteer registrations', timestamps: data.signups.map((item) => item.created_at) },
  ].map(({ label, timestamps }) => ({ label, result: forecastNextWeek(timestamps) }))

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 text-slate-700 shadow-sm sm:p-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-slate-500">Community analytics</p>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Reports</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Summary of help requests, donation pledges, and volunteer registrations.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportReportCsv(data)}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => exportReportPdf(data)}
            className="rounded-xl bg-[#102847] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#18385f]"
          >
            Export PDF
          </button>
        </div>
      </header>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map(({ label, value, detail }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-500">{label}</p>
            <p className="mt-2 text-3xl font-extrabold tracking-tight text-[#102847]">{value}</p>
            <p className="mt-1 text-xs text-slate-500">{detail}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-3">
        <Breakdown title="Calls for help" values={requestBreakdown} />
        <Breakdown
          title="Donations by type"
          values={donationTypes.length ? donationTypes : [['No pledges', 0]]}
        />
        <Breakdown
          title="Volunteer registrations"
          values={volunteerStatuses.length ? volunteerStatuses : [['No registrations', 0]]}
        />
      </div>

      <section className="mt-5 rounded-2xl border border-blue-100 bg-blue-50/60 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.14em] text-blue-700">Machine learning</p>
            <h3 className="mt-1 text-lg font-extrabold text-slate-900">Next 7-day activity forecast</h3>
            <p className="mt-1 text-sm text-slate-600">
              A local linear regression estimates volume from the last 14 days of records.
            </p>
          </div>
          <span className="rounded-full border border-blue-100 bg-white px-3 py-1.5 text-xs font-semibold text-blue-800">
            Runs privately in this dashboard
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {forecasts.map(({ label, result }) => (
            <div key={label} className="rounded-xl border border-blue-100 bg-white p-4">
              <p className="text-sm font-semibold text-slate-500">{label}</p>
              {result ? (
                <div className="mt-1 flex items-baseline justify-between gap-2">
                  <p className="text-2xl font-extrabold text-[#102847]">~{result.total}</p>
                  <span
                    className={`text-xs font-bold ${result.direction === 'Increasing' ? 'text-emerald-700' : result.direction === 'Decreasing' ? 'text-amber-700' : 'text-slate-500'}`}
                  >
                    {result.direction}
                  </span>
                </div>
              ) : (
                <p className="mt-2 text-sm text-slate-500">Not enough recent records</p>
              )}
              <p className="mt-1 text-xs text-slate-400">Estimated records next week</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-500">
          Estimates are directional, based on a small recent history, and are not guaranteed outcomes.
        </p>
      </section>

      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200">
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
          <h3 className="font-bold text-slate-900">Latest community activity</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Recent requests, pledges, and volunteer registrations.
          </p>
        </div>
        <div className="divide-y divide-slate-200">
          {[
            ...data.requests.map((request) => ({
              type: 'Help request',
              title: request.title,
              detail: request.request_type,
              status: request.status,
              created: request.created_at,
            })),
            ...data.contributions.map((contribution) => ({
              type: 'Donation',
              title: contribution.activity_title,
              detail: contribution.contribution_type,
              status: contribution.status,
              created: contribution.created_at,
            })),
            ...data.signups.map((signup) => ({
              type: 'Volunteer',
              title:
                data.activities.find((activity) => activity.id === signup.activity_id)?.title ??
                'Community activity',
              detail: signup.role_name,
              status: signup.status,
              created: signup.created_at,
            })),
          ]
            .sort((first, second) => second.created.localeCompare(first.created))
            .slice(0, 8)
            .map((item, index) => (
              <div
                key={`${item.type}-${item.created}-${index}`}
                className="flex flex-wrap items-center gap-3 px-4 py-3"
              >
                <span className="w-24 shrink-0 text-xs font-semibold text-slate-500">{item.type}</span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800">
                  {item.title}
                </span>
                <span className="text-xs text-slate-500">{item.detail}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  {item.status}
                </span>
                <time className="w-24 text-right text-xs text-slate-500" dateTime={item.created}>
                  {new Date(item.created).toLocaleDateString()}
                </time>
              </div>
            ))}
          {!data.requests.length && !data.contributions.length && !data.signups.length && (
            <p className="px-4 py-6 text-center text-sm text-slate-500">
              No community activity to report yet.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
