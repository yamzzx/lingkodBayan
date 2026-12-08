import { useState } from 'react'
import {
  ChartNoAxesCombined,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LocateFixed,
  LogOut,
  Menu,
  PackageCheck,
  UsersRound,
  X,
} from 'lucide-react'
import type {
  AdminDashboardData,
  CommunityActivity,
  CommunityRequest,
  ContributionStatus,
  SupplyPoint,
} from '../../lib/supabase'
import { Activities } from './Activities'
import { Impact } from './Impact'
import { Inventory } from './Inventory'
import { Overview } from './Overview'
import { Reports } from './Reports'
import { Requests } from './Requests'
import { Volunteers } from './Volunteers'

const sections = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'activities', label: 'Activities', icon: ClipboardList },
  { id: 'volunteers', label: 'Volunteers', icon: UsersRound },
  { id: 'requests', label: 'Requests', icon: LocateFixed },
  { id: 'inventory', label: 'Inventory', icon: PackageCheck },
  { id: 'impact', label: 'Impact', icon: ChartNoAxesCombined },
  { id: 'reports', label: 'Reports', icon: FileText },
] as const

type SectionId = (typeof sections)[number]['id']

interface AdminDashboardProps {
  data: AdminDashboardData | null
  error: string
  refreshing: boolean
  onCreateActivity: () => void
  onSignOut: () => void
  onRefresh: () => void
  onAcceptActivity: (activityId: string) => void
  onRejectActivity: (activityId: string) => void
  onToggleActivity: (activity: CommunityActivity) => void
  onScheduleSaved: () => void
  onRequestStatusChange: (request: CommunityRequest, status: CommunityRequest['status']) => void
  onQuantityChange: (point: SupplyPoint, quantity: number) => void
  onContributionStatusChange: (id: string, status: ContributionStatus) => void
}

export function AdminDashboard({
  data,
  error,
  refreshing,
  onCreateActivity,
  onSignOut,
  onRefresh,
  onAcceptActivity,
  onRejectActivity,
  onToggleActivity,
  onScheduleSaved,
  onRequestStatusChange,
  onQuantityChange,
  onContributionStatusChange,
}: AdminDashboardProps) {
  const [activeSection, setActiveSection] = useState<SectionId>('overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const activeLabel = sections.find((item) => item.id === activeSection)?.label ?? 'Overview'

  return (
    <section id="admin-dashboard" className="bg-slate-50 px-3 py-6 text-slate-900 sm:px-5 sm:py-10 lg:px-8 lg:py-12">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-end sm:gap-5 sm:p-7">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-slate-500">
              Administrator workspace
            </p>
            <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Community dashboard</h1>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Review activities, volunteer registrations, requests, and relief supplies.
            </p>
          </div>
          <button
            onClick={onCreateActivity}
            className="min-h-11 w-full rounded-xl bg-sun px-4 py-3 font-extrabold text-[#102847] shadow-sm sm:w-fit"
          >
            + Create activity
          </button>
        </header>

        <div className="mt-5 grid min-w-0 gap-4 xl:mt-8 xl:grid-cols-[240px_minmax(0,1fr)] xl:gap-6">
          <div className="sticky top-[5.25rem] z-20 flex items-center justify-between gap-3 rounded-2xl bg-[#102847] p-2 text-white shadow-lg xl:hidden">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-haspopup="dialog"
              aria-expanded={mobileNavOpen}
              className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-xl px-3 text-left font-bold hover:bg-white/10"
            >
              <Menu size={20} aria-hidden="true" />
              <span className="truncate">{activeLabel}</span>
            </button>
            <span className="px-2 text-xs font-semibold text-white/70">Admin menu</span>
          </div>

          {mobileNavOpen && (
            <div className="fixed inset-0 z-[60] xl:hidden" role="presentation">
              <button
                type="button"
                aria-label="Close admin menu"
                className="absolute inset-0 h-full w-full bg-slate-950/50 backdrop-blur-sm"
                onClick={() => setMobileNavOpen(false)}
              />
              <aside
                role="dialog"
                aria-modal="true"
                aria-label="Admin dashboard sections"
                className="mobile-drawer absolute inset-y-0 left-0 flex w-[min(20rem,88vw)] flex-col bg-[#102847] p-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))] text-white shadow-2xl"
              >
                <div className="mb-5 flex items-center justify-between gap-3 border-b border-white/15 pb-4">
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-[.14em] text-white/60">Administrator</p>
                    <p className="mt-1 truncate text-lg font-extrabold">Community dashboard</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close admin menu"
                    onClick={() => setMobileNavOpen(false)}
                    className="grid h-11 w-11 shrink-0 place-items-center rounded-xl hover:bg-white/10"
                  >
                    <X size={21} />
                  </button>
                </div>
                <nav className="grid gap-2" aria-label="Admin dashboard sections">
                  {sections.map(({ id, label, icon: Icon }) => {
                    const active = activeSection === id
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-current={active ? 'page' : undefined}
                        onClick={() => {
                          setActiveSection(id)
                          setMobileNavOpen(false)
                        }}
                        className={`flex min-h-12 items-center gap-3 rounded-xl px-3 text-left text-sm font-bold ${active ? 'bg-[#F5B33D] text-[#102847]' : 'text-white/90 hover:bg-white/10'}`}
                      >
                        <Icon size={19} aria-hidden="true" />
                        {label}
                      </button>
                    )
                  })}
                </nav>
                <button
                  type="button"
                  onClick={() => {
                    setMobileNavOpen(false)
                    onSignOut()
                  }}
                  className="mt-auto flex min-h-12 items-center gap-3 rounded-xl border-t border-white/15 px-3 pt-3 text-left text-sm font-bold text-white/90 hover:bg-white/10"
                >
                  <LogOut size={19} aria-hidden="true" />
                  Sign out
                </button>
              </aside>
            </div>
          )}

          <aside
            className="hidden xl:sticky xl:top-28 xl:block xl:self-start xl:rounded-2xl xl:border xl:border-white/10 xl:bg-[#102847] xl:p-3 xl:text-white xl:shadow-lg"
            aria-label="Admin dashboard sections"
          >
            <nav className="grid gap-2">
              {sections.map(({ id, label, icon: Icon }) => {
                const active = activeSection === id
                return (
                  <button
                    key={id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveSection(id)}
                    className={`flex min-h-11 items-center gap-2.5 rounded-xl px-3 text-left text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B33D] ${active ? 'bg-[#F5B33D] text-[#102847] shadow-sm' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}
                  >
                    <Icon size={17} strokeWidth={2.2} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                )
              })}
              <button
                type="button"
                onClick={onSignOut}
                className="mt-2 flex min-h-11 items-center gap-2.5 rounded-xl border-t border-white/15 px-3 pt-3 text-left text-sm font-bold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B33D]"
              >
                <LogOut size={17} strokeWidth={2.2} aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </nav>
          </aside>

          <main className="min-w-0" aria-live="polite">
            {!data ? (
              <p className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600 shadow-sm">
                Loading dashboard data…
              </p>
            ) : (
              <>
                {activeSection === 'overview' && <Overview data={data} />}
                {activeSection === 'activities' && (
                  <Activities
                    data={data}
                    onAccept={onAcceptActivity}
                    onReject={onRejectActivity}
                    onToggle={onToggleActivity}
                    onScheduleSaved={onScheduleSaved}
                  />
                )}
                {activeSection === 'volunteers' && (
                  <Volunteers data={data} error={error} refreshing={refreshing} onRefresh={onRefresh} />
                )}
                {activeSection === 'requests' && (
                  <Requests data={data} onStatusChange={onRequestStatusChange} />
                )}
                {activeSection === 'inventory' && (
                  <Inventory data={data} onQuantityChange={onQuantityChange} />
                )}
                {activeSection === 'impact' && (
                  <Impact data={data} onStatusChange={onContributionStatusChange} />
                )}
                {activeSection === 'reports' && <Reports data={data} />}
              </>
            )}
          </main>
        </div>
      </div>
    </section>
  )
}
