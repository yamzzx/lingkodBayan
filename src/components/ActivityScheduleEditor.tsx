import { useEffect, useState } from 'react'
import { updateActivitySchedule, type CommunityActivity } from '../lib/supabase'

function toLocalDateTime(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 16)
}

export function ActivityScheduleEditor({
  activity,
  onSaved,
}: {
  activity: CommunityActivity
  onSaved: () => void
}) {
  const [schedule, setSchedule] = useState(() => toLocalDateTime(activity.starts_at || activity.schedule))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    setSchedule(toLocalDateTime(activity.starts_at || activity.schedule))
  }, [activity.schedule, activity.starts_at])

  async function save() {
    const startsAt = new Date(schedule)
    if (!schedule || Number.isNaN(startsAt.getTime()) || startsAt.toISOString() === activity.starts_at) return
    setBusy(true)
    setError('')
    try {
      await updateActivitySchedule(activity.id, startsAt.toLocaleString(), startsAt.toISOString())
      onSaved()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not update the schedule.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-3 flex flex-col gap-2 sm:flex-row">
      <label className="min-w-0 flex-1 text-xs font-semibold text-slate-600">
        Schedule
        <input
          type="datetime-local"
          value={schedule}
          onChange={(event) => setSchedule(event.target.value)}
          className="mt-1 block min-h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm"
        />
      </label>
      <button
        disabled={
          busy ||
          !schedule ||
          Number.isNaN(new Date(schedule).getTime()) ||
          new Date(schedule).toISOString() === activity.starts_at
        }
        onClick={() => void save()}
        className="self-end rounded-lg bg-[#102847] px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
      >
        {busy ? 'Saving…' : 'Save schedule'}
      </button>
      {error && (
        <p role="alert" className="self-end text-xs text-rose-700">
          {error}
        </p>
      )}
    </div>
  )
}
