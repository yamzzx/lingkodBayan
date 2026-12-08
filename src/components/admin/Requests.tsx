import type { AdminDashboardData, CommunityRequest } from '../../lib/supabase'

export function Requests({
  data,
  onStatusChange,
}: {
  data: AdminDashboardData
  onStatusChange: (request: CommunityRequest, status: CommunityRequest['status']) => void
}) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-4 text-slate-700 shadow-sm sm:p-6">
      <header className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[.14em] text-slate-500">Transport & evacuation</p>
        <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Community requests</h2>
        <p className="mt-1 text-sm text-slate-500">Review requests and keep their status up to date.</p>
      </header>
      <div className="space-y-3">
        {data.requests.map((request) => (
          <article
            key={request.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4"
          >
            <div className="min-w-0 flex-1 break-words">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-slate-900">{request.title}</h3>
                <span className="rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700">
                  {request.request_type}
                </span>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {request.pickup_location}
                {request.destination ? ` → ${request.destination}` : ''}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {request.people_count} people · {request.description}
              </p>
              <p className="mt-1 text-xs text-slate-500">Contact: {request.requester_contact}</p>
            </div>
            <label className="w-full text-xs font-bold text-slate-600 sm:w-auto">
              Status
              <select
                value={request.status}
                onChange={(event) =>
                  onStatusChange(request, event.target.value as CommunityRequest['status'])
                }
                className="mt-1 block min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium sm:w-auto"
              >
                <option>Open</option>
                <option>Matched</option>
                <option>Resolved</option>
              </select>
            </label>
          </article>
        ))}
        {!data.requests.length && (
          <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No community requests yet.
          </p>
        )}
      </div>
    </section>
  )
}
