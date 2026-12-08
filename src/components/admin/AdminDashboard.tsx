import { useState } from 'react'
import {
  ChartNoAxesCombined,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LocateFixed,
  LogOut,
  PackageCheck,
  UsersRound,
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

  return (
    <section id="admin-dashboard" className="bg-slate-50 px-5 py-10 text-slate-900 sm:py-12 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col justify-between gap-5 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-end sm:p-7">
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
            className="w-fit rounded-xl bg-sun px-4 py-3 font-extrabold text-[#102847] shadow-sm"
          >
            + Create activity
          </button>
        </header>

        <div className="mt-8 grid gap-4 xl:grid-cols-[220px_minmax(0,1fr)] xl:gap-6">
          <aside
            className="sticky top-[5.25rem] z-20 -mx-5 bg-[#102847] px-5 py-2 shadow-lg shadow-slate-900/10 sm:-mx-8 sm:px-8 lg:-mx-8 lg:px-8 xl:top-28 xl:mx-0 xl:self-start xl:rounded-2xl xl:border xl:border-white/10 xl:p-3"
            aria-label="Admin dashboard sections"
          >
            <nav className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden xl:grid xl:overflow-visible xl:pb-0">
              {sections.map(({ id, label, icon: Icon }) => {
                const active = activeSection === id
                return (
                  <button
                    key={id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveSection(id)}
                    className={`flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3.5 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B33D] xl:w-full xl:px-3 ${active ? 'bg-[#F5B33D] text-[#102847] shadow-sm' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}
                  >
                    <Icon size={17} strokeWidth={2.2} aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                )
              })}
              <button
                type="button"
                onClick={onSignOut}
                className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3.5 text-sm font-bold text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5B33D] xl:mt-2 xl:w-full xl:rounded-t-none xl:border-t xl:border-white/15 xl:px-3 xl:pt-3"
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
