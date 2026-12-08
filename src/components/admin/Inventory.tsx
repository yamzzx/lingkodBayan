import type { AdminDashboardData, SupplyPoint } from '../../lib/supabase'

export function Inventory({
  data,
  onQuantityChange,
}: {
  data: AdminDashboardData
  onQuantityChange: (point: SupplyPoint, quantity: number) => void
}) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-4 text-slate-700 shadow-sm sm:p-6">
      <header className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[.14em] text-slate-500">Relief resources</p>
        <h2 className="mt-1 text-2xl font-extrabold text-slate-900">Inventory</h2>
        <p className="mt-1 text-sm text-slate-500">
          Review supply locations and update available quantities.
        </p>
      </header>
      <div className="space-y-3">
        {data.supplies.map((point) => (
          <article
            key={point.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4"
          >
            <div className="min-w-0 flex-1 break-words">
              <h3 className="font-bold text-slate-900">
                {point.item_name} <span className="font-normal text-slate-500">· {point.category}</span>
              </h3>
              <p className="mt-1 text-sm text-slate-600">{point.location}</p>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1">
              <button
                aria-label={`Decrease ${point.item_name} quantity`}
                disabled={point.quantity <= 0}
                onClick={() => onQuantityChange(point, point.quantity - 1)}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-lg font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
              >
                −
              </button>
              <span className="max-w-32 text-center text-sm font-bold text-slate-800">
                {point.quantity} {point.unit}
              </span>
              <button
                aria-label={`Increase ${point.item_name} quantity`}
                onClick={() => onQuantityChange(point, point.quantity + 1)}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-lg font-semibold text-slate-700 hover:bg-slate-100"
              >
                +
              </button>
            </div>
          </article>
        ))}
        {!data.supplies.length && (
          <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
            No supply points yet.
          </p>
        )}
      </div>
    </section>
  )
}
