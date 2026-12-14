import { ActivityScheduleEditor } from '../../components/ActivityScheduleEditor'
import type { AdminDashboardData, CommunityActivity } from '../../lib/supabase'

export function Activities({
  data,
  onAccept,
  onReject,
  onToggle,
  onScheduleSaved,
}: {
  data: AdminDashboardData
  onAccept: (activityId: string) => void
  onReject: (activityId: string) => void
  onToggle: (activity: CommunityActivity) => void
  onScheduleSaved: () => void
}) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-4 text-slate-700 shadow-sm sm:p-6">
      <header className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[.14em] text-slate-500">Community programs</p>
        <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Activities</h2>
        <p className="mt-1 text-sm text-slate-500">
          Review submissions and manage published activity details.
        </p>
      </header>
      <div className="space-y-3">
        {data.activities.map((activity) => (
          <article key={activity.id} className="rounded-2xl p-4">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  {activity.organization_name}
                </p>
                <h3 className="mt-1 break-words text-lg font-bold text-slate-900">{activity.title}</h3>
                <p className="mt-1 text-sm text-slate-600">
                  {activity.schedule} · {activity.location}
                </p>
                {activity.organizer_contact && (
                  <p className="mt-1 text-sm text-slate-600">Contact: {activity.organizer_contact}</p>
                )}
                <p className="mt-2 text-xs font-bold text-slate-500">
                  Review: {activity.review_status ?? 'Accepted'}
                  {activity.is_active === false && ' · Closed'}
                </p>
                <ActivityScheduleEditor activity={activity} onSaved={onScheduleSaved} />
              </div>
              <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
                {activity.review_status === 'Pending' && (
                  <>
                    <button
                      onClick={() => onAccept(activity.id)}
                      className="min-h-11 rounded-lg bg-[#102847] px-3 py-2 text-xs font-bold text-white"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => onReject(activity.id)}
                      className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700"
                    >
                      Reject
                    </button>
                  </>
                )}
                <button
                  onClick={() => onToggle(activity)}
                  className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700"
                >
                  {activity.is_active === false ? 'Reopen' : 'Close activity'}
                </button>
              </div>
            </div>
          </article>
        ))}
        {!data.activities.length && (
          <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No activities yet.
          </p>
        )}
      </div>
    </section>
  )
}
