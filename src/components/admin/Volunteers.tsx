import type { AdminDashboardData } from '../../lib/supabase'

export function Volunteers({
  data,
  error,
  refreshing,
  onRefresh,
}: {
  data: AdminDashboardData
  error: string
  refreshing: boolean
  onRefresh: () => void
}) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-4 text-slate-700 shadow-sm sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.14em] text-slate-500">Community support</p>
          <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Volunteers</h2>
          <p className="mt-1 text-sm text-slate-500">
            {data.signups.length} registration{data.signups.length === 1 ? '' : 's'} for community activities.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-700 disabled:opacity-60 sm:w-auto"
        >
          {refreshing ? 'Refreshing…' : 'Refresh registrations'}
        </button>
      </header>
      {error && (
        <p role="alert" className="mt-4 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
          Could not load registrations: {error}
        </p>
      )}
      <div className="mt-5 space-y-3">
        {data.signups.map((signup) => {
          const activity = data.activities.find((item) => item.id === signup.activity_id)
          return (
            <article key={signup.id} className="rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-bold text-slate-900">
                    {signup.role_name} <span className="font-normal text-slate-500">·</span>{' '}
                    {activity?.title ?? 'Community activity'}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">{signup.availability}</p>
                  {(signup.volunteer_name || signup.volunteer_contact) && (
                    <p className="mt-1 text-xs text-slate-500">
                      {signup.volunteer_name}
                      {signup.volunteer_name && signup.volunteer_contact ? ' · ' : ''}
                      {signup.volunteer_contact}
                    </p>
                  )}
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                  {signup.status}
                </span>
              </div>
            </article>
          )
        })}
        {!data.signups.length && (
          <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No volunteer registrations yet.
          </p>
        )}
      </div>
    </section>
  )
}
