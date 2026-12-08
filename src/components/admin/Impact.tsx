import type { AdminDashboardData, Contribution, ContributionStatus } from '../../lib/supabase'

export function Impact({
  data,
  onStatusChange,
}: {
  data: AdminDashboardData
  onStatusChange: (contributionId: string, status: ContributionStatus) => void
}) {
  const totals = [
    ['Total pledges', data.contributions.length],
    ['Confirmed', data.contributions.filter((item) => item.status === 'Confirmed').length],
    ['Completed', data.contributions.filter((item) => item.status === 'Completed').length],
  ] as const
  const statuses: ContributionStatus[] = [
    'Pending',
    'Received',
    'Accepted',
    'Rejected',
    'Canceled',
    'Completed',
    'Pledged',
    'Confirmed',
  ]

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-4 text-slate-700 shadow-sm sm:p-6">
      <header className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[.14em] text-slate-500">Community contributions</p>
        <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Impact</h2>
        <p className="mt-1 text-sm text-slate-500">Review pledge progress and update contribution status.</p>
      </header>
      <div className="grid gap-3 sm:grid-cols-3">
        {totals.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-extrabold text-[#102847]">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 divide-y divide-slate-200">
        {data.contributions.map((contribution: Contribution) => (
          <div key={contribution.id} className="flex flex-wrap items-start justify-between gap-4 py-4">
            <div className="min-w-0">
              <p className="font-bold text-slate-900">{contribution.activity_title}</p>
              <p className="text-sm text-slate-600">{contribution.contribution_type}</p>
              {contribution.donation_delivery && (
                <p className="text-xs text-slate-500">Delivery: {contribution.donation_delivery}</p>
              )}
              {(contribution.contributor_name || contribution.contributor_contact) && (
                <p className="mt-1 text-xs text-slate-500">
                  {contribution.contributor_name}
                  {contribution.contributor_name && contribution.contributor_contact ? ' · ' : ''}
                  {contribution.contributor_contact}
                </p>
              )}
            </div>
            <label className="w-full text-xs font-bold text-slate-600 sm:w-auto">
              Status
              <select
                value={contribution.status}
                onChange={(event) =>
                  onStatusChange(contribution.id, event.target.value as ContributionStatus)
                }
                className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium sm:w-auto"
              >
                {statuses.map((status) => (
                  <option key={status}>{status}</option>
                ))}
              </select>
            </label>
          </div>
        ))}
        {!data.contributions.length && (
          <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No pledges recorded yet.
          </p>
        )}
      </div>
    </section>
  )
}
