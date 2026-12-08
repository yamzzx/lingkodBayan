import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import type { User } from '@supabase/supabase-js'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  HandHeart,
  LocateFixed,
  MapPin,
  Menu,
  PackagePlus,
  Users,
  X,
} from 'lucide-react'
import {
  fetchActivities,
  fetchAdminDashboardData,
  fetchContributions,
  fetchSubmissionUpdates,
  cancelTrackedSubmission,
  pledgeContribution,
  fetchMyActivities,
  addSupplyPoint,
  createActivity,
  createCommunityRequest,
  fetchCommunityRequests,
  fetchMySignups,
  fetchOrganizerSignups,
  fetchOrganizerContributions,
  fetchRequestMatches,
  fetchSupplyPoints,
  signUpForRole,
  setActivityActive,
  setCommunityRequestStatus,
  updateContributionStatus,
  offerRequestMatch,
  updateSupplyQuantity,
  updateSignupStatus,
  reviewActivity,
  supabase,
  type ActivityCategory,
  type AdminDashboardData,
  type CommunityActivity,
  type CommunityRequest,
  type Contribution,
  type ContributionStatus,
  type SubmissionUpdate,
  type OrganizerContribution,
  type RequestMatch,
  type SupplyPoint,
  type VolunteerSignup,
} from './lib/supabase'
import { ModalShell } from './components/ModalShell'
import { FormField, SelectField } from './components/FormFields'
import { ActivityScheduleEditor } from './components/ActivityScheduleEditor'
import { AdminDashboard } from './components/admin/AdminDashboard'

type AuthMode = 'admin'
type FeatureMode = 'activity' | 'volunteer' | 'supply' | 'request' | 'match'
interface SavedPledgeCode {
  token: string
  activityTitle: string
}

function FeatureForm({
  mode,
  activity,
  request,
  isAdmin,
  onClose,
  onSaved,
  requireContact,
}: {
  mode: FeatureMode
  activity?: CommunityActivity
  request?: CommunityRequest
  isAdmin: boolean
  onClose: () => void
  onSaved: (message: string, trackingToken: string) => void
  requireContact: boolean
}) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [volunteerRole, setVolunteerRole] = useState('Packing goods')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (name: string) => String(form.get(name) ?? '').trim()
    const name = value('contact_name')
    const contact = value('contact_info')
    if (mode === 'volunteer' && requireContact && !name && !contact) {
      setError('Add your name or a way to contact you so the organizer can respond.')
      return
    }
    if (
      (mode === 'request' && !value('requester_contact')) ||
      (mode === 'match' && !value('responder_contact'))
    ) {
      setError('Add a phone number or email address so the community can coordinate this response.')
      return
    }
    setBusy(true)
    setError('')
    try {
      if (mode === 'activity') {
        const startsAt = new Date(value('schedule'))
        await createActivity({
          title: value('title'),
          organization_name: value('organization'),
          category: value('category') as ActivityCategory,
          description: value('description'),
          location: value('location'),
          schedule: startsAt.toLocaleString(),
          starts_at: startsAt.toISOString(),
          needed: value('needed'),
          organizer_contact: value('organizer_contact'),
          review_status: isAdmin ? 'Accepted' : 'Pending',
        })
      }
      let trackingToken = ''
      if (mode === 'volunteer' && activity)
        trackingToken = await signUpForRole(
          activity,
          volunteerRole === 'Other' ? value('volunteer_role_other') : volunteerRole,
          value('availability'),
          {
            name,
            contact,
          },
        )
      if (mode === 'supply')
        await addSupplyPoint({
          category: value('category') as SupplyPoint['category'],
          item_name: value('item'),
          location: value('location'),
          quantity: Number(value('quantity')),
          unit: value('unit') || 'items',
        })
      if (mode === 'request')
        await createCommunityRequest({
          request_type: value('request_type') as CommunityRequest['request_type'],
          title: value('title'),
          description: value('description'),
          pickup_location: value('pickup'),
          destination: value('destination'),
          people_count: Number(value('people')),
          requester_contact: value('requester_contact'),
        })
      if (mode === 'match' && request)
        await offerRequestMatch(
          request.id,
          value('resource'),
          Number(value('capacity')),
          value('availability'),
          value('responder_contact'),
        )
      onSaved(
        mode === 'volunteer'
          ? 'Your volunteer registration was submitted and accepted.'
          : mode === 'activity'
            ? isAdmin
              ? 'Your activity was created and published.'
              : 'Your activity was submitted for administrator review. It will appear publicly after approval.'
            : 'Your update has been shared with the community.',
        trackingToken,
      )
      onClose()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save this information.')
    } finally {
      setBusy(false)
    }
  }
  const field = (name: string, label: string, placeholder = '', required = true) => (
    <FormField name={name} label={label} placeholder={placeholder} required={required} />
  )
  const select = (name: string, label: string, options: string[]) => (
    <SelectField name={name} label={label} options={options} />
  )
  const title = {
    activity: 'Post a community activity',
    volunteer: `Join ${activity?.title}`,
    supply: 'Add a drop-off and stock listing',
    request: 'Post a transport or evacuation request',
    match: `Offer help: ${request?.title}`,
  }[mode]
  return (
    <ModalShell
      title={title}
      onClose={onClose}
      backdropClassName={
        ['volunteer', 'request', 'supply', 'match', 'activity'].includes(mode) ? 'bg-[#102847]/85' : undefined
      }
    >
      <div
        className={`mx-auto w-full ${mode === 'volunteer' ? 'max-w-xl' : 'max-w-2xl'} rounded-3xl bg-white p-5 shadow-2xl sm:p-8`}
      >
        {mode === 'volunteer' ? (
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-teal-50 text-civic">
                <Users size={21} />
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[.14em] text-civic">
                  Volunteer registration
                </p>
                <h2 className="mt-1 text-xl font-extrabold leading-tight sm:text-2xl">Join this activity</h2>
                <p className="mt-1 text-sm font-semibold text-slate-600">{activity?.title}</p>
              </div>
            </div>
            <button
              aria-label="Close"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100"
            >
              <X size={20} />
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold">{title}</h2>
            <button aria-label="Close" onClick={onClose}>
              <X />
            </button>
          </div>
        )}
        <form onSubmit={submit} className="mt-6 space-y-5">
          {mode === 'activity' && (
            <>
              {field('title', 'Activity title')}
              {field('organization', 'NGO, LGU, or group')}
              {select('category', 'Activity type', [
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
              ])}
              <label className="block text-sm font-bold">
                Description
                <textarea
                  name="description"
                  required
                  rows={3}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3"
                />
              </label>
              {field('location', 'Location')}
              <label className="block text-sm font-bold">
                Date and time
                <input
                  name="schedule"
                  type="datetime-local"
                  required
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3"
                />
              </label>
              {field('needed', 'Roles or support needed')}
              {field('organizer_contact', 'Organization contact (phone or email)', '', !isAdmin)}
            </>
          )}
          {mode === 'volunteer' && (
            <>
              <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-2xl bg-teal-50 px-4 py-3 text-sm text-slate-700">
                <span className="inline-flex items-center gap-2">
                  <MapPin size={15} className="text-civic" />
                  {activity?.location}
                </span>
                <span className="inline-flex items-center gap-2">
                  <CalendarDays size={15} className="text-civic" />
                  {activity?.schedule}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-600">
                {requireContact
                  ? 'Share a name or contact method so the organizer can follow up. You do not need an account.'
                  : 'Your account will be linked to this registration. Add contact details if you prefer another way for the organizer to reach you.'}
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                {field('contact_name', 'Your name', 'Full name', false)}
                {field('contact_info', 'Contact information', 'Phone or email', false)}
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-bold">
                  Volunteer role
                  <select
                    name="role"
                    value={volunteerRole}
                    onChange={(event) => setVolunteerRole(event.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3"
                  >
                    {[
                      'Packing goods',
                      'Rescue support',
                      'Field work',
                      'Distribution',
                      'Medical support',
                      'Driver',
                      'Other',
                    ].map((role) => (
                      <option key={role}>{role}</option>
                    ))}
                  </select>
                </label>
                {volunteerRole === 'Other' && (
                  <div className="sm:col-span-2">
                    {field(
                      'volunteer_role_other',
                      'Specify volunteer role',
                      'What kind of volunteer work?',
                      true,
                    )}
                  </div>
                )}
                {field('availability', 'Availability', 'e.g. Sep 27, 8 AM–12 PM')}
              </div>
            </>
          )}
          {mode === 'supply' && (
            <>
              {select('category', 'Supply category', ['Food', 'Clothing', 'Medical'])}
              {field('item', 'Item or supply description')}
              {field('location', 'Drop-off location')}
              {field('quantity', 'Available quantity', 'e.g. 25')}
              {field('unit', 'Unit', 'packs, boxes, kits', false)}
            </>
          )}
          {mode === 'request' && (
            <>
              {select('request_type', 'Request type', ['Transport', 'Evacuation'])}
              {field('title', 'Request title')}
              {field('pickup', 'Pickup or incident location')}
              {field('destination', 'Shelter or destination', 'Shelter name or address', false)}
              {field('people', 'People needing assistance', '1')}
              {field('requester_contact', 'Contact for coordination (phone or email)')}
              <p className="-mt-2 text-xs text-slate-600">
                This contact will be visible to community members who can help.
              </p>
              <label className="block text-sm font-bold">
                Details
                <textarea
                  name="description"
                  rows={3}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3"
                />
              </label>
            </>
          )}
          {mode === 'match' && (
            <>
              {select('resource', 'Resource you can provide', [
                'Relief goods vehicle',
                'Passenger vehicle',
                'Rescue team',
                'Relocation support',
                'Other response team',
              ])}
              {field('capacity', 'Vehicle seats or team capacity', '1')}
              {field('availability', 'Availability and dispatch window', 'e.g. Now until 6 PM')}
              {field('responder_contact', 'Contact for coordination (phone or email)')}
              <p className="-mt-2 text-xs text-slate-600">
                This contact will be visible to the community so requesters can reach you.
              </p>
            </>
          )}
          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}
          <button
            disabled={busy}
            className="w-full rounded-xl bg-civic py-3 font-bold text-white disabled:opacity-60"
          >
            {busy
              ? 'Submitting…'
              : mode === 'volunteer'
                ? 'Confirm volunteer registration'
                : 'Save and share'}
          </button>
        </form>
      </div>
    </ModalShell>
  )
}

const activities: CommunityActivity[] = [
  {
    id: 'demo-1',
    title: 'Flood Relief Packing Day',
    organization_name: 'Barangay Purisima pob.',
    category: 'Volunteer',
    description: 'Pack family food kits and hygiene essentials for flood-affected neighbors.',
    location: 'Purisima Covered Court',
    schedule: 'Tomorrow · 8:00 AM',
    needed: '35 volunteers needed',
    participants_count: 18,
    image_tone: 'bg-white text-slate-600',
  },
  {
    id: 'demo-2',
    title: 'Food Drive for Evacuation Centers',
    organization_name: 'Bayanihan Kitchen',
    category: 'Food',
    description: 'Help provide ready-to-eat meals, rice, water, and canned goods.',
    location: 'North Elementary School',
    schedule: 'Sep 27 · All day',
    needed: 'Food packs needed',
    participants_count: 42,
    image_tone: 'bg-[#F5B33D] text-slate-600',
  },
  {
    id: 'demo-3',
    title: 'Mobile Health & Medicine Station',
    organization_name: 'Community Health Team',
    category: 'Medical',
    description: 'Donate first-aid items or volunteer with basic health screening.',
    location: 'Riverside Barangay Hall',
    schedule: 'Sep 28 · 9:00 AM',
    needed: 'Medical supplies needed',
    participants_count: 12,
    image_tone: 'bg-white text-slate-600',
  },
  {
    id: 'demo-4',
    title: 'Safe Ride for Families',
    organization_name: 'Tulong Transport Network',
    category: 'Transport',
    description: 'Support transport for families moving safely to evacuation sites.',
    location: 'East Gate Assembly Point',
    schedule: 'Sep 27 · 6:00 AM',
    needed: 'Drivers & vehicles needed',
    participants_count: 9,
    image_tone: 'bg-white text-slate-600',
  },
  {
    id: 'demo-5',
    title: 'Clothing & Essentials Collection',
    organization_name: 'Kabataan Para sa Bayan',
    category: 'Clothing',
    description: 'Contribute clean clothes, blankets, footwear, and baby essentials.',
    location: 'Municipal Civic Center',
    schedule: 'Accepting until Sep 30',
    needed: 'Donations needed',
    participants_count: 26,
    image_tone: 'bg-white text-slate-600',
  },
  {
    id: 'demo-6',
    title: 'Evacuation Center Play Day',
    organization_name: 'Kalinga Volunteers',
    category: 'Community',
    description: 'Bring comfort and activities to children and families in the center.',
    location: 'West High School Gym',
    schedule: 'Sep 29 · 2:00 PM',
    needed: 'Activity volunteers needed',
    participants_count: 15,
    image_tone: 'bg-white text-slate-600',
  },
]
const categories: Array<ActivityCategory | 'All'> = [
  'All',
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

function AuthModal({ onClose, onSuccess }: { onClose: () => void; onSuccess: (message: string) => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const title = 'Administrator sign in'
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!supabase) {
      setError('Supabase is not configured. Add your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.')
      return
    }
    setLoading(true)
    try {
      const result = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (result.error) {
        const message = result.error.message
        if (/email not confirmed/i.test(message)) {
          setError(
            'Supabase still considers this account unconfirmed. Ask a project admin to check the account status in Authentication → Users.',
          )
        } else if (/invalid login credentials/i.test(message)) {
          setError('The email or password is incorrect. Check your administrator credentials and try again.')
        } else if (result.error.status === 429) {
          setError('Too many attempts. Wait a few minutes, then try again.')
        } else {
          setError(message)
        }
        return
      }
      if (result.data.user?.app_metadata?.role !== 'admin') {
        await supabase.auth.signOut()
        setError(
          'This account does not have administrator access. Ask the project administrator to grant the trusted app_metadata.role = admin claim, then sign in again.',
        )
        return
      }
      onSuccess('Welcome back.')
      onClose()
    } catch (reason) {
      setError(
        reason instanceof Error && /fetch|network|load failed/i.test(reason.message)
          ? 'Could not reach the Supabase sign-in service. Check your connection, confirm the Supabase project is active, and verify the configured project URL.'
          : reason instanceof Error
            ? reason.message
            : 'Sign in failed. Please try again.',
      )
    } finally {
      setLoading(false)
    }
  }
  return (
    <ModalShell title={title} onClose={onClose} backgroundImage="/landingpage.png">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-[#102847]/20 bg-white p-6 shadow-2xl sm:p-8">
        <div className="flex justify-between gap-4">
          <div>
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-civic">
              <HandHeart size={21} />
            </span>
            <h2 className="mt-4 text-2xl font-extrabold">{title}</h2>
            <p className="mt-1 text-sm text-slate-600">
              Admin access is restricted to approved administrator accounts.
            </p>
          </div>
          <button
            aria-label="Close"
            onClick={onClose}
            className="h-fit rounded-lg p-1 text-slate-600 hover:bg-white"
          >
            <X />
          </button>
        </div>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-bold">
            Email address
            <input
              required
              type="email"
              autoComplete="email"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 outline-none focus:border-civic focus:ring-2 focus:ring-teal-100"
              placeholder="you@example.com"
            />
          </label>
          <label className="block text-sm font-bold">
            Password
            <input
              required
              minLength={6}
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3 outline-none focus:border-civic focus:ring-2 focus:ring-teal-100"
              placeholder="At least 6 characters"
            />
          </label>
          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}
          <button
            disabled={loading}
            className="min-h-12 w-full rounded-xl bg-civic py-3.5 font-bold text-white hover:bg-[#102847] disabled:opacity-60"
          >
            {loading ? 'Please wait...' : 'Sign in as administrator'}
          </button>
        </form>
        <p className="mt-5 text-center text-xs text-slate-600">
          Administrator accounts are created and managed by the system administrator.
        </p>
      </div>
    </ModalShell>
  )
}

function PledgeModal({
  activity,
  onClose,
  onComplete,
  requireContact,
}: {
  activity: CommunityActivity
  onClose: () => void
  onComplete: (message: string, trackingToken: string) => void
  requireContact: boolean
}) {
  const [type, setType] = useState(
    ['Volunteer', 'Community Service', 'Outreach Program', 'Educational service', 'Offered Service'].includes(
      activity.category,
    )
      ? 'Volunteer time'
      : activity.category === 'Clothing'
        ? 'Clothing donation'
        : activity.category === 'Medical'
          ? 'Medical supplies'
          : activity.category === 'Transport'
            ? 'Transport support'
            : 'Food donation',
  )
  const [details, setDetails] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [name, setName] = useState('')
  const [contact, setContact] = useState('')
  const [delivery, setDelivery] = useState<'Pickup requested' | 'Self delivery'>('Self delivery')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (requireContact && !name.trim() && !contact.trim()) {
      setError('Add your name or a way to contact you so the organizer can respond.')
      return
    }
    if (type !== 'Volunteer time' && delivery === 'Pickup requested' && !contact.trim()) {
      setError('Add a phone number or email so the organizer can arrange pickup.')
      return
    }
    setLoading(true)
    try {
      const result = await pledgeContribution(
        activity,
        type,
        details,
        {
          name: name.trim(),
          contact: contact.trim(),
        },
        type === 'Volunteer time' ? null : delivery,
      )
      onComplete(`Thank you! Your ${type.toLowerCase()} pledge has been recorded.`, result.trackingToken)
      onClose()
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to save your pledge.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <ModalShell
      title={`Contribute to ${activity.title}`}
      onClose={onClose}
      backdropClassName="bg-[#102847]/85"
    >
      <div className="mx-auto w-full max-w-xl rounded-3xl bg-white p-5 shadow-2xl sm:p-8">
        <div className="flex justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.14em] text-civic">Make a pledge</p>
            <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">{activity.title}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {activity.organization_name} · {activity.category}
            </p>
          </div>
          <button
            aria-label="Close"
            onClick={onClose}
            className="h-fit rounded-lg p-1 text-slate-600 hover:bg-white"
          >
            <X />
          </button>
        </div>
        <form onSubmit={submit} className="mt-6 space-y-5">
          <div className="flex flex-wrap gap-x-5 gap-y-2 rounded-2xl bg-teal-50 px-4 py-3 text-sm text-slate-700">
            <span className="inline-flex items-center gap-2">
              <MapPin size={15} className="text-civic" />
              {activity.location}
            </span>
            <span className="inline-flex items-center gap-2">
              <CalendarDays size={15} className="text-civic" />
              {activity.schedule}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-slate-600">
            {requireContact
              ? 'No account needed. Add your name or contact information so the organizer can respond.'
              : 'Your account is linked to this pledge. Add contact details if you want the organizer to use another way to reach you.'}
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-bold">
              Your name <span className="font-normal text-slate-600">(optional)</span>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3"
                placeholder="Name"
              />
            </label>
            <label className="block text-sm font-bold">
              Contact information{' '}
              <span className="font-normal text-slate-600">
                {type !== 'Volunteer time' && delivery === 'Pickup requested' ? '(required for pickup)' : ''}
              </span>
              <input
                value={contact}
                onChange={(event) => setContact(event.target.value)}
                required={type !== 'Volunteer time' && delivery === 'Pickup requested'}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-3"
                placeholder="Phone or email"
              />
            </label>
          </div>
          <label className="block text-sm font-bold">
            How would you like to help?
            <select
              value={type}
              onChange={(event) => setType(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 outline-none focus:border-civic"
            >
              <option>Volunteer time</option>
              <option>Food donation</option>
              <option>Clothing donation</option>
              <option>Medical supplies</option>
              <option>Transport support</option>
              <option>Financial donation</option>
            </select>
          </label>
          {type !== 'Volunteer time' && (
            <fieldset>
              <legend className="text-sm font-bold">How will you get it to the organization?</legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                {(
                  [
                    ['Self delivery', 'I’ll deliver it', 'Bring your donation to the organization.'],
                    [
                      'Pickup requested',
                      'Request pickup',
                      'The organizer can contact you to arrange pickup.',
                    ],
                  ] as const
                ).map(([value, label, description]) => (
                  <label
                    key={value}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition ${delivery === value ? 'border-civic bg-teal-50 ring-1 ring-civic' : 'border-slate-200 bg-white hover:border-civic'}`}
                  >
                    <input
                      type="radio"
                      name="delivery"
                      value={value}
                      checked={delivery === value}
                      onChange={() => setDelivery(value)}
                      className="mt-1 accent-[#102847]"
                    />
                    <span>
                      <span className="block text-sm font-bold">{label}</span>
                      <span className="mt-1 block text-xs leading-relaxed text-slate-600">{description}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <label className="block text-sm font-bold">
            What can you contribute? <span className="font-normal text-slate-600">(optional)</span>
            <textarea
              value={details}
              onChange={(event) => setDetails(event.target.value)}
              rows={3}
              className="mt-1.5 w-full resize-none rounded-xl border border-slate-200 px-3.5 py-3 outline-none focus:border-civic"
              placeholder="Example: 2 food packs, a van for 4 families, or 3 volunteer hours"
            />
          </label>
          {error && (
            <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-700">
              {error}
            </p>
          )}
          <button
            disabled={loading}
            className="w-full rounded-xl bg-civic py-3.5 font-bold text-white hover:bg-[#102847] disabled:opacity-60"
          >
            {loading ? 'Saving your pledge...' : 'Confirm my pledge'}
          </button>
        </form>
      </div>
    </ModalShell>
  )
}

function ActivityCard({
  activity,
  onContribute,
  onVolunteer,
}: {
  activity: CommunityActivity
  onContribute: () => void
  onVolunteer: () => void
}) {
  const goal = Number(activity.needed.match(/\d+/)?.[0] ?? 0)
  const fulfilled = goal > 0 ? Math.min(100, Math.round((activity.participants_count / goal) * 100)) : null
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-[1.25rem] border border-slate-200 bg-white shadow-lg shadow-slate-900/10 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-slate-900/10">
      <div className="relative h-48 overflow-hidden bg-white">
        <img
          src="/landingpage.png"
          alt="Community responders helping during a flood"
          className="h-full w-full object-cover"
        />
        <span className="absolute left-4 top-4 rounded-full bg-[#F5B33D] px-3 py-1 text-xs font-bold text-slate-600">
          Active
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <p className="text-xs font-extrabold uppercase tracking-[.12em] text-[#102847]">
          {activity.needed || activity.category}
        </p>
        <h3 className="mt-3 min-h-14 break-words text-xl font-extrabold leading-tight text-[#102847]">
          {activity.title}
        </h3>
        {activity.organizer_contact && (
          <p className="mt-1 text-xs text-slate-600">Contact: {activity.organizer_contact}</p>
        )}
        <p className="mt-5 flex min-w-0 items-center gap-2 break-words text-sm text-slate-600">
          <MapPin size={16} className="shrink-0 text-[#102847]" />
          {activity.location}
        </p>
        <div className="mt-auto pt-6">
          {fulfilled !== null ? (
            <>
              <div className="flex justify-between gap-2 text-xs text-slate-600">
                <span>{fulfilled}% fulfilled</span>
                <span className="font-extrabold text-slate-600">{100 - fulfilled}% still needed</span>
              </div>
              <div
                role="progressbar"
                aria-label={`${activity.title} fulfilled`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={fulfilled}
                className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#102847]/10"
              >
                <div className="h-full rounded-full bg-[#102847]" style={{ width: `${fulfilled}%` }} />
              </div>
            </>
          ) : (
            <p className="text-sm font-bold text-slate-600">{activity.needed}</p>
          )}
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            onClick={onContribute}
            className="rounded-xl bg-[#102847] px-3 py-3 text-sm font-extrabold text-white hover:bg-[#102847]/90"
          >
            Pledge
          </button>
          <button
            onClick={onVolunteer}
            className="rounded-xl bg-[#F5B33D] px-3 py-3 text-sm font-extrabold text-slate-600 hover:bg-[#F5B33D]/90"
          >
            Volunteer
          </button>
        </div>
      </div>
    </article>
  )
}

function SubmissionTracker({
  initialToken,
  savedCodes,
  onTokenChange,
}: {
  initialToken: string
  savedCodes: SavedPledgeCode[]
  onTokenChange: (token: string, activityTitle: string) => void
}) {
  const [tokenInput, setTokenInput] = useState(initialToken)
  const [updates, setUpdates] = useState<SubmissionUpdate[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [activeToken, setActiveToken] = useState(initialToken)
  const cancellableSources = (['pledge'] as const).filter((source) => {
    const latestUpdate = updates.find((update) => update.source === source)
    return (
      latestUpdate &&
      ['Pending', 'Received', 'Accepted', 'Pledged', 'Confirmed'].includes(latestUpdate.status)
    )
  })

  const loadUpdates = useCallback(async (token: string) => {
    const rows = await fetchSubmissionUpdates(token.trim())
    setUpdates(rows)
    setError(rows.length ? '' : 'No updates found for this code yet. Check the code and try again.')
    return rows
  }, [])

  useEffect(() => {
    if (!activeToken) return
    let active = true
    const refresh = async () => {
      try {
        const rows = await fetchSubmissionUpdates(activeToken)
        if (active) {
          setUpdates(rows)
          setError('')
        }
      } catch (reason) {
        if (active) setError(reason instanceof Error ? reason.message : 'Could not load updates.')
      }
    }
    void refresh()
    const timer = window.setInterval(refresh, 30_000)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [activeToken])

  useEffect(() => {
    setTokenInput(initialToken)
    setActiveToken(initialToken)
  }, [initialToken])

  async function findUpdates(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const token = tokenInput.trim()
    try {
      const rows = await loadUpdates(token)
      setActiveToken(token)
      const pledge = rows.find((update) => update.source === 'pledge')
      if (token && pledge) onTokenChange(token, pledge.activity_title || 'Pledge')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not load updates.')
    } finally {
      setLoading(false)
    }
  }

  async function cancel(source: 'pledge' | 'volunteer') {
    setLoading(true)
    setError('')
    try {
      await cancelTrackedSubmission(activeToken, source)
      await loadUpdates(activeToken)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not cancel this submission.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="mx-auto my-8 max-w-7xl rounded-[1.75rem] border border-white/80 bg-white p-5 shadow-lg shadow-slate-900/10 sm:p-7">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[.15em] text-civic">Submission updates</p>
        <h2 className="mt-1 text-2xl font-extrabold">Track a pledge</h2>
        <p className="mt-2 text-sm text-slate-600">
          Enter the private tracking code shown after pledging. Updates refresh automatically while this page
          is open.
        </p>
        <form onSubmit={findUpdates} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            value={tokenInput}
            onChange={(event) => {
              setTokenInput(event.target.value)
              setActiveToken('')
              setUpdates([])
            }}
            aria-label="Pledge tracking code"
            placeholder="Paste your pledge tracking code"
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-3.5 py-2"
          />
          {savedCodes.length > 0 && (
            <select
              aria-label="Choose a saved pledge code by activity"
              value={savedCodes.find((saved) => saved.token === tokenInput)?.token ?? ''}
              onChange={(event) => {
                setTokenInput(event.target.value)
                setActiveToken('')
                setUpdates([])
              }}
              className="min-h-11 min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm sm:max-w-64"
            >
              <option value="">Saved pledge codes</option>
              {savedCodes.map((saved) => (
                <option key={saved.token} value={saved.token}>
                  {saved.activityTitle} · {saved.token.slice(-6)}
                </option>
              ))}
            </select>
          )}
          <button
            disabled={loading || !tokenInput.trim()}
            className="rounded-xl bg-civic px-5 py-2 font-bold text-white disabled:opacity-50"
          >
            {loading ? 'Loading…' : 'Track updates'}
          </button>
        </form>
        {savedCodes.find((saved) => saved.token === tokenInput) && (
          <p className="mt-2 text-xs text-slate-600">
            Code for {savedCodes.find((saved) => saved.token === tokenInput)?.activityTitle}; the full code is
            shown above.
          </p>
        )}
        {error && (
          <p role="status" className="mt-3 text-sm text-slate-600">
            {error}
          </p>
        )}
        {updates.length > 0 && (
          <div className="mt-5 divide-y divide-stone-100">
            {updates.map((update, index) => (
              <article
                key={`${update.created_at}-${index}`}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start sm:justify-between"
              >
                <div>
                  <p className="font-bold">
                    {update.activity_title ?? 'Community activity'} · {update.source}
                  </p>
                  <p className="text-sm text-slate-600">{update.message}</p>
                </div>
                <time className="shrink-0 text-xs text-slate-600" dateTime={update.created_at}>
                  {new Date(update.created_at).toLocaleString()}
                </time>
              </article>
            ))}
          </div>
        )}
        {activeToken && cancellableSources.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {cancellableSources.map((source) => (
              <button
                key={source}
                disabled={loading}
                onClick={() => void cancel(source)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 disabled:opacity-50"
              >
                Cancel {source}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [adminData, setAdminData] = useState<AdminDashboardData | null>(null)
  const [adminDataError, setAdminDataError] = useState('')
  const [refreshingAdminData, setRefreshingAdminData] = useState(false)
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)
  const [activeCategory, setActiveCategory] = useState<ActivityCategory | 'All'>('All')
  const [communityActivities, setCommunityActivities] = useState(activities)
  const [myActivities, setMyActivities] = useState<CommunityActivity[]>([])
  const [organizerSignups, setOrganizerSignups] = useState<VolunteerSignup[]>([])
  const [organizerContributions, setOrganizerContributions] = useState<OrganizerContribution[]>([])
  const [contributions, setContributions] = useState<Contribution[]>([])
  const [selectedActivity, setSelectedActivity] = useState<CommunityActivity | null>(null)
  const [featureMode, setFeatureMode] = useState<FeatureMode | null>(null)
  const [volunteerActivity, setVolunteerActivity] = useState<CommunityActivity | undefined>()
  const [signups, setSignups] = useState<VolunteerSignup[]>([])
  const [supplyPoints, setSupplyPoints] = useState<SupplyPoint[]>([])
  const [communityRequests, setCommunityRequests] = useState<CommunityRequest[]>([])
  const [requestMatches, setRequestMatches] = useState<RequestMatch[]>([])
  const [matchRequest, setMatchRequest] = useState<CommunityRequest | undefined>()
  const [menuOpen, setMenuOpen] = useState(false)
  const [showMyDashboard, setShowMyDashboard] = useState(false)
  const [notice, setNotice] = useState('')
  const [savedPledgeCodes, setSavedPledgeCodes] = useState<SavedPledgeCode[]>(() => {
    try {
      const storedCodes = window.localStorage.getItem('lingkodbayan-pledge-codes')
      if (storedCodes !== null) {
        const saved = JSON.parse(storedCodes)
        if (Array.isArray(saved)) {
          return saved
            .filter(
              (code): code is SavedPledgeCode =>
                typeof code?.token === 'string' && typeof code?.activityTitle === 'string',
            )
            .slice(0, 25)
        }
      }
      const storedTokens = window.localStorage.getItem('lingkodbayan-tracking-tokens')
      const savedTokens = storedTokens ? JSON.parse(storedTokens) : []
      const legacyTokens = Array.isArray(savedTokens)
        ? savedTokens.filter((token): token is string => typeof token === 'string')
        : []
      const previous = window.localStorage.getItem('lingkodbayan-tracking-token')
      const tokens = previous
        ? [previous, ...legacyTokens.filter((token) => token !== previous)]
        : legacyTokens
      return tokens.slice(0, 25).map((token) => ({ token, activityTitle: 'Saved pledge' }))
    } catch {
      return []
    }
  })
  const [trackingToken, setTrackingToken] = useState(() => savedPledgeCodes[0]?.token ?? '')
  const saveTrackingToken = (token: string, activityTitle: string) => {
    setTrackingToken(token)
    setSavedPledgeCodes((previous) => {
      const existing = previous.find((saved) => saved.token === token)
      const next = [
        { token, activityTitle: activityTitle || existing?.activityTitle || 'Saved pledge' },
        ...previous.filter((saved) => saved.token !== token),
      ].slice(0, 25)
      try {
        window.localStorage.setItem('lingkodbayan-pledge-codes', JSON.stringify(next))
      } catch {
        // The code remains visible in the success message if storage is disabled.
      }
      return next
    })
    try {
      window.localStorage.setItem('lingkodbayan-tracking-token', token)
    } catch {
      // The tracking code remains available in the success message if storage is disabled.
    }
  }
  const isAdmin = user?.app_metadata?.role === 'admin'
  useEffect(() => {
    if (!supabase) return
    supabase.auth
      .getSession()
      .then(({ data }) => setUser(data.session?.user ?? null))
      .catch((error: Error) => setNotice(error.message))
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) =>
      setUser(session?.user ?? null),
    )
    return () => listener.subscription.unsubscribe()
  }, [])
  const refreshCommunityData = useCallback(() => {
    fetchActivities()
      .then((data) => {
        // Keep the sample activities only in demo mode. An empty result from a
        // configured database is a real empty feed, not a reason to show stale samples.
        if (supabase) setCommunityActivities(data)
      })
      .catch((error) => setNotice(error.message))
    fetchSupplyPoints()
      .then(setSupplyPoints)
      .catch((error: Error) => setNotice(error.message))
    fetchCommunityRequests()
      .then(setCommunityRequests)
      .catch((error: Error) => setNotice(error.message))
    fetchRequestMatches()
      .then(setRequestMatches)
      .catch((error: Error) => setNotice(error.message))
    if (user) {
      fetchContributions()
        .then(setContributions)
        .catch((error: Error) => setNotice(error.message))
      fetchMySignups(user.id)
        .then(setSignups)
        .catch((error: Error) => setNotice(error.message))
      fetchMyActivities(user.id)
        .then((mine) => {
          setMyActivities(mine)
          const activityIds = mine.map((activity) => activity.id)
          return Promise.all([
            fetchOrganizerSignups(activityIds),
            fetchOrganizerContributions(activityIds),
          ] as const)
        })
        .then(([registrations, pledges]) => {
          setOrganizerSignups(registrations)
          setOrganizerContributions(pledges)
        })
        .catch((error) => setNotice(error.message))
    } else {
      setMyActivities([])
      setOrganizerSignups([])
      setOrganizerContributions([])
      setSignups([])
      setContributions([])
    }
    if (isAdmin) {
      setAdminDataError('')
      fetchAdminDashboardData()
        .then((data) => {
          setAdminData(data)
          setAdminDataError('')
        })
        .catch((error: Error) => {
          setAdminDataError(error.message)
          setNotice(error.message)
        })
    } else {
      setAdminData(null)
      setAdminDataError('')
    }
  }, [user, isAdmin])
  useEffect(() => {
    refreshCommunityData()
    const client = supabase
    if (!client) return
    let refreshTimeout: ReturnType<typeof setTimeout> | undefined
    const scheduleRefresh = () => {
      if (refreshTimeout) clearTimeout(refreshTimeout)
      refreshTimeout = setTimeout(refreshCommunityData, 150)
    }
    const channel = client
      .channel('community-feed')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'activities' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'volunteer_signups' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'supply_points' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'community_requests' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'request_matches' }, scheduleRefresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contributions' }, scheduleRefresh)
      .subscribe()
    return () => {
      if (refreshTimeout) clearTimeout(refreshTimeout)
      void client.removeChannel(channel)
    }
  }, [refreshCommunityData])
  const displayed = useMemo(
    () =>
      activeCategory === 'All'
        ? communityActivities
        : communityActivities.filter((activity) => activity.category === activeCategory),
    [activeCategory, communityActivities],
  )
  const firstName = user?.user_metadata?.first_name || user?.email?.split('@')[0] || 'Neighbor'
  const contribute = (activity: CommunityActivity) => setSelectedActivity(activity)
  const acceptActivity = async (activityId: string) => {
    try {
      await reviewActivity(activityId, 'Accepted')
      refreshCommunityData()
      await refreshAdminDashboard()
    } catch (reason) {
      refreshCommunityData()
      setNotice(reason instanceof Error ? reason.message : 'Could not accept this activity.')
      return
    }
    setNotice('Activity accepted and published.')
  }
  const signOut = async () => {
    if (supabase) await supabase.auth.signOut()
    setShowMyDashboard(false)
    setNotice('You have been signed out.')
  }
  const refreshAdminDashboard = async () => {
    setRefreshingAdminData(true)
    setAdminDataError('')
    try {
      setAdminData(await fetchAdminDashboardData())
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not load admin registrations.'
      setAdminDataError(message)
      setNotice(message)
    } finally {
      setRefreshingAdminData(false)
    }
  }
  const changeContributionStatus = async (contributionId: string, status: ContributionStatus) => {
    try {
      await updateContributionStatus(contributionId, status)
      setAdminData((current) =>
        current
          ? {
              ...current,
              contributions: current.contributions.map((item) =>
                item.id === contributionId ? { ...item, status } : item,
              ),
            }
          : current,
      )
      setAdminData(await fetchAdminDashboardData())
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not update the pledge status.')
    }
  }
  const rejectActivity = async (activityId: string) => {
    try {
      await reviewActivity(activityId, 'Rejected')
      await refreshAdminDashboard()
      setNotice('Activity rejected.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not reject this activity.')
    }
  }
  const toggleActivity = async (activity: CommunityActivity) => {
    const reopening = activity.is_active === false
    try {
      await setActivityActive(activity.id, reopening)
      await refreshAdminDashboard()
      setNotice(reopening ? 'Activity reopened.' : 'Activity closed.')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not update this activity.')
    }
  }
  const changeRequestStatus = async (requestId: string, status: CommunityRequest['status']) => {
    try {
      await setCommunityRequestStatus(requestId, status)
      await refreshAdminDashboard()
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not update this request.')
    }
  }
  const changeSupplyQuantity = async (point: SupplyPoint, quantity: number) => {
    try {
      await updateSupplyQuantity(point, quantity)
      await refreshAdminDashboard()
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Could not update the supply quantity.')
    }
  }
  return (
    <div className="min-h-screen bg-white px-0 pb-2 pt-2 text-ink sm:px-4 sm:pt-4">
      <header className="sticky top-2 z-30 mx-auto max-w-[1560px] rounded-[1.25rem] border border-[#102847] bg-[#102847] text-white shadow-lg shadow-slate-900/10 backdrop-blur">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 py-3 lg:px-8">
          <a href="#top" onClick={() => setShowMyDashboard(false)} className="flex items-center gap-3">
            <img
              src="/img/logo.jpg"
              alt=""
              aria-hidden="true"
              className="h-11 w-11 rounded-2xl bg-white object-contain p-0.5 shadow-md"
            />
            <span>
              <span className="block text-base font-extrabold tracking-tight">LingkodBayan</span>
              <span className="block text-[9px] font-bold tracking-wide text-slate-300">
                Kanlungan ng sambayanan
              </span>
            </span>
          </a>
          <nav className="hidden gap-6 text-sm font-bold text-slate-200 md:flex">
            {!isAdmin && !showMyDashboard && (
              <>
                <a href="#activities" className="hover:text-civic">
                  Find a cause
                </a>
                <a href="#how-it-works" className="hover:text-civic">
                  How it works
                </a>
                <a href="#coordination" className="hover:text-civic">
                  Coordination
                </a>
              </>
            )}
            {user && !isAdmin && (
              <a
                href="#dashboard"
                onClick={(event) => {
                  event.preventDefault()
                  setShowMyDashboard(true)
                }}
                className="hover:text-civic"
              >
                My workspace
              </a>
            )}
            {showMyDashboard && !isAdmin && (
              <button onClick={() => setShowMyDashboard(false)} className="hover:text-civic">
                Community home
              </button>
            )}
            {isAdmin && (
              <a href="#admin-dashboard" className="hover:text-civic">
                Admin workspace
              </a>
            )}
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            {isAdmin ? (
              <span className="rounded-xl bg-white px-4 py-2 text-sm font-bold text-slate-600">
                Administrator
              </span>
            ) : (
              <>
                {user && (
                  <button onClick={signOut} className="px-2 py-2 text-sm font-bold text-slate-600">
                    Sign out
                  </button>
                )}
                <button
                  onClick={() => setAuthMode('admin')}
                  className="rounded-xl border border-white/50 px-4 py-2 text-sm font-bold text-white"
                >
                  Admin sign in
                </button>
              </>
            )}
          </div>
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-xl p-2.5 text-white hover:bg-white/10 md:hidden"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
          >
            {menuOpen ? <X /> : <Menu />}
          </button>
        </div>
        {menuOpen && (
          <div className="fixed inset-0 z-40 md:hidden" id="mobile-navigation">
            <button
              aria-label="Close navigation menu"
              className="absolute inset-0 h-full w-full bg-transparent"
              onClick={() => setMenuOpen(false)}
            />
            <aside className="mobile-drawer absolute inset-y-0 left-0 flex w-[min(16rem,78vw)] flex-col bg-[#ffffff] px-5 pb-6 pt-[max(1.25rem,env(safe-area-inset-top))] text-slate-600 shadow-2xl">
              <div className="mb-8 flex items-center justify-between">
                <span className="flex items-center gap-3 text-lg font-extrabold text-slate-600">
                  <img src="/img/logo.jpg" alt="" className="h-9 w-9 rounded-xl object-contain" />
                  LingkodBayan
                </span>
              </div>
              <nav className="grid gap-2 text-sm font-bold">
                {!isAdmin && !showMyDashboard && (
                  <>
                    <a className="drawer-link" href="#activities" onClick={() => setMenuOpen(false)}>
                      Find a cause
                    </a>
                    <a className="drawer-link" href="#how-it-works" onClick={() => setMenuOpen(false)}>
                      How it works
                    </a>
                    <a className="drawer-link" href="#coordination" onClick={() => setMenuOpen(false)}>
                      Coordination
                    </a>
                  </>
                )}
                {user && !isAdmin && (
                  <button
                    className="drawer-link text-left"
                    onClick={() => {
                      setShowMyDashboard(true)
                      setMenuOpen(false)
                    }}
                  >
                    My workspace
                  </button>
                )}
                {showMyDashboard && !isAdmin && (
                  <button
                    className="drawer-link text-left"
                    onClick={() => {
                      setShowMyDashboard(false)
                      setMenuOpen(false)
                    }}
                  >
                    Community home
                  </button>
                )}
                {isAdmin && (
                  <a className="drawer-link" href="#admin-dashboard" onClick={() => setMenuOpen(false)}>
                    Admin workspace
                  </a>
                )}
              </nav>
              {!isAdmin && (
                <div className="mt-auto grid gap-3 border-t border-slate-200/20 pt-5">
                  {user && (
                    <button
                      className="w-full rounded-xl border border-slate-200 px-4 py-3 text-left font-bold text-slate-600"
                      onClick={() => {
                        void signOut()
                        setMenuOpen(false)
                        setShowMyDashboard(false)
                      }}
                    >
                      Sign out
                    </button>
                  )}
                  <button
                    className="w-full rounded-xl bg-[#102847] px-4 py-3 text-left font-bold text-white shadow-sm hover:bg-[#102847]"
                    onClick={() => {
                      setAuthMode('admin')
                      setMenuOpen(false)
                    }}
                  >
                    Admin sign in
                  </button>
                </div>
              )}
            </aside>
          </div>
        )}
      </header>
      <main id="top">
        {!isAdmin && !showMyDashboard && (
          <section
            className="relative mx-auto mt-3 min-h-[540px] max-w-[1560px] overflow-hidden rounded-[1.5rem] bg-cover bg-[center_42%] px-4 py-10 shadow-sm sm:min-h-[620px] sm:px-8 sm:py-16 lg:px-12 lg:py-20"
            style={{ backgroundImage: "url('/landingpage.png')" }}
          >
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-r from-[#102847]/95 via-[#102847]/80 to-[#102847]/15"
            />
            <div className="relative mx-auto max-w-7xl">
              <div>
                <p className="inline-flex items-center gap-2 border-l-4 border-[#f5b33d] px-3 py-1.5 text-xs font-bold uppercase tracking-[.14em] text-white">
                  Neighbors helping neighbors
                </p>
                <h1 className="mt-5 max-w-4xl break-words text-3xl font-extrabold leading-[1.08] tracking-tight text-white min-[375px]:text-4xl sm:text-5xl lg:text-6xl">
                  When our community needs help, <span className="text-[#f5b33d]">we show up.</span>
                </h1>
                <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/90">
                  Find trusted local activities, donate what you can, or lend your time—without relying on
                  scattered posts and spreadsheets.
                </p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <button
                    onClick={() =>
                      document.getElementById('activities')?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#102847] px-5 py-3.5 font-bold text-white shadow-lg shadow-slate-900/10 transition hover:bg-[#102847]"
                  >
                    Find a way to help <ArrowRight size={18} />
                  </button>
                  <button
                    onClick={() =>
                      document.getElementById('coordination')?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="min-h-11 rounded-xl border border-[#102847] bg-white px-5 py-3.5 font-bold text-[#102847] transition hover:bg-[#ffffff]"
                  >
                    Coordinate community help
                  </button>
                </div>
                <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm font-semibold text-white">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 size={17} className="text-[#f5b33d]" /> Local organizations
                  </span>
                  <span className="flex items-center gap-2">
                    <CheckCircle2 size={17} className="text-[#f5b33d]" /> Clear, direct impact
                  </span>
                </div>
              </div>
            </div>
          </section>
        )}
        {isAdmin && (
          <AdminDashboard
            data={adminData}
            error={adminDataError}
            refreshing={refreshingAdminData}
            onCreateActivity={() => setFeatureMode('activity')}
            onSignOut={() => void signOut()}
            onRefresh={() => void refreshAdminDashboard()}
            onAcceptActivity={(activityId) => void acceptActivity(activityId)}
            onRejectActivity={(activityId) => void rejectActivity(activityId)}
            onToggleActivity={(activity) => void toggleActivity(activity)}
            onScheduleSaved={refreshCommunityData}
            onRequestStatusChange={(request, status) => void changeRequestStatus(request.id, status)}
            onQuantityChange={(point, quantity) => void changeSupplyQuantity(point, quantity)}
            onContributionStatusChange={(id, status) => void changeContributionStatus(id, status)}
          />
        )}
        {user && !isAdmin && showMyDashboard && (
          <section id="dashboard" className="px-5 py-12 sm:py-16 lg:px-8">
            <div className="mx-auto max-w-7xl">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                <div>
                  <p className="text-sm font-bold uppercase tracking-[.16em] text-civic">
                    Volunteer & organizer workspace
                  </p>
                  <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                    Welcome back, {firstName}.
                  </h2>
                  <p className="mt-2 max-w-2xl text-slate-600">
                    Find a shift, organize a local program, or coordinate the supplies and transport your
                    community needs.
                  </p>
                </div>
                <button
                  onClick={() => setFeatureMode('activity')}
                  className="inline-flex w-fit items-center gap-2 rounded-xl bg-civic px-5 py-3 font-bold text-white"
                >
                  <CalendarDays size={17} /> Organize a program
                </button>
              </div>
              <div className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  ['Volunteer roles', String(signups.length), 'Your registrations'],
                  ['Programs organized', String(myActivities.length), 'Your community events'],
                  ['Help pledges', String(contributions.length), 'Your recent contributions'],
                  [
                    'Open requests',
                    String(communityRequests.filter((request) => request.status === 'Open').length),
                    'Transport and evacuation',
                  ],
                ].map(([label, value, detail]) => (
                  <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4">
                    <p className="text-sm font-semibold text-slate-600">{label}</p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-600">{value}</p>
                    <p className="mt-1 text-xs text-slate-600">{detail}</p>
                  </div>
                ))}
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <button
                  onClick={() =>
                    document.getElementById('activities')?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="rounded-2xl bg-white p-4 text-left hover:bg-white"
                >
                  <Users className="text-civic" />
                  <b className="mt-3 block">Find volunteer shifts</b>
                  <span className="mt-1 block text-sm text-slate-600">
                    Choose a role and set your availability.
                  </span>
                </button>
                <button
                  onClick={() => setFeatureMode('activity')}
                  className="rounded-2xl bg-[#F5B33D] p-4 text-left hover:bg-[#F5B33D]"
                >
                  <CalendarDays className="text-slate-600" />
                  <b className="mt-3 block">Create an event or program</b>
                  <span className="mt-1 block text-sm text-slate-600">
                    Post a need and coordinate volunteers.
                  </span>
                </button>
                <button
                  onClick={() => {
                    setFeatureMode('supply')
                    document.getElementById('coordination')?.scrollIntoView({ behavior: 'smooth' })
                  }}
                  className="rounded-2xl bg-white p-4 text-left hover:bg-white"
                >
                  <PackagePlus className="text-slate-600" />
                  <b className="mt-3 block">Manage relief supplies</b>
                  <span className="mt-1 block text-sm text-slate-600">
                    Add a drop-off point or update stock.
                  </span>
                </button>
                <button
                  onClick={() => {
                    setFeatureMode('request')
                    document.getElementById('coordination')?.scrollIntoView({ behavior: 'smooth' })
                  }}
                  className="rounded-2xl bg-white p-4 text-left hover:bg-white"
                >
                  <LocateFixed className="text-slate-600" />
                  <b className="mt-3 block">Coordinate transport</b>
                  <span className="mt-1 block text-sm text-slate-600">
                    Post a transport or evacuation request.
                  </span>
                </button>
              </div>
              <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 sm:p-7">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[.15em] text-civic">My activity</p>
                    <h3 className="mt-1 text-2xl font-extrabold">Volunteer commitments</h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Review your selected roles, availability, and progress.
                    </p>
                  </div>
                  <span className="w-fit rounded-full bg-white px-3 py-1.5 text-sm font-bold text-slate-600">
                    {
                      signups.filter(
                        (signup) => !['Completed', 'Canceled', 'Rejected'].includes(signup.status),
                      ).length
                    }{' '}
                    active
                  </span>
                </div>
                {signups.length ? (
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {signups.map((signup) => {
                      const activity = communityActivities.find((item) => item.id === signup.activity_id)
                      return (
                        <article key={signup.id} className="rounded-2xl bg-white p-4">
                          <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                            {signup.role_name}
                          </p>
                          <h4 className="mt-1 font-extrabold">{activity?.title ?? 'Community activity'}</h4>
                          <p className="mt-1 text-sm text-slate-600">{signup.availability}</p>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold text-slate-600">
                              {signup.status}
                            </span>
                            {['Accepted', 'Confirmed'].includes(signup.status) && (
                              <button
                                onClick={() =>
                                  updateSignupStatus(signup.id, 'Completed')
                                    .then(refreshCommunityData)
                                    .catch((error) => setNotice(error.message))
                                }
                                className="min-h-10 rounded-lg bg-white px-3 py-2 text-xs font-bold text-slate-600 shadow-sm"
                              >
                                Mark completed
                              </button>
                            )}
                          </div>
                        </article>
                      )
                    })}
                  </div>
                ) : (
                  <div className="mt-5 rounded-2xl bg-white p-5 text-center">
                    <p className="font-bold text-slate-600">
                      You haven’t signed up for a volunteer role yet.
                    </p>
                    <button
                      onClick={() =>
                        document.getElementById('activities')?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="mt-3 min-h-11 rounded-xl bg-civic px-4 py-2.5 font-bold text-white"
                    >
                      Explore volunteer roles
                    </button>
                  </div>
                )}
              </div>
              <div className="mt-8 rounded-3xl border border-slate-200 bg-white p-5 sm:p-7">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[.15em] text-civic">
                      Organizer workspace
                    </p>
                    <h3 className="mt-1 text-2xl font-extrabold">Programs I organize</h3>
                    <p className="mt-1 text-sm text-slate-600">
                      Manage visibility and review volunteer registrations and pledges for your events.
                    </p>
                  </div>
                  <button
                    onClick={() => setFeatureMode('activity')}
                    className="w-fit rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600"
                  >
                    Create a program
                  </button>
                </div>
                {myActivities.length ? (
                  <div className="mt-5 grid gap-4 lg:grid-cols-2">
                    {myActivities.map((activity) => {
                      const registrations = organizerSignups.filter(
                        (signup) => signup.activity_id === activity.id,
                      )
                      const pledges = organizerContributions.filter(
                        (pledge) => pledge.activity_id === activity.id,
                      )
                      return (
                        <article key={activity.id} className="rounded-2xl bg-white p-4 sm:p-5">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                                {activity.organization_name}
                              </p>
                              <h4 className="mt-1 text-lg font-extrabold">{activity.title}</h4>
                            </div>
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-bold ${activity.is_active ? 'bg-white text-slate-600' : 'bg-white text-slate-600'}`}
                            >
                              {activity.is_active ? 'Open' : 'Closed'}
                            </span>
                          </div>
                          <p className="mt-2 text-sm text-slate-600">
                            {activity.schedule} · {activity.location}
                          </p>
                          {activity.organizer_contact && (
                            <p className="mt-1 text-sm text-slate-600">
                              Contact: {activity.organizer_contact}
                            </p>
                          )}
                          {activity.review_status && activity.review_status !== 'Accepted' && (
                            <p className="mt-2 rounded-lg bg-[#F5B33D] px-3 py-2 text-xs font-semibold text-slate-600">
                              Review status: {activity.review_status}. This activity is not public until an
                              administrator accepts it.
                            </p>
                          )}
                          <ActivityScheduleEditor activity={activity} onSaved={refreshCommunityData} />
                          <div className="mt-4 flex items-center justify-between">
                            <span className="text-sm font-semibold text-slate-600">
                              {registrations.length} volunteer{' '}
                              {registrations.length === 1 ? 'registration' : 'registrations'}
                            </span>
                            <button
                              onClick={() =>
                                setActivityActive(activity.id, !activity.is_active)
                                  .then(() => {
                                    setNotice(activity.is_active ? 'Program closed.' : 'Program reopened.')
                                    refreshCommunityData()
                                  })
                                  .catch((error) => setNotice(error.message))
                              }
                              className="rounded-lg bg-white px-3 py-2 text-xs font-bold text-slate-600 shadow-sm"
                            >
                              {activity.is_active ? 'Close program' : 'Reopen program'}
                            </button>
                          </div>
                          {registrations.length > 0 && (
                            <div className="mt-4 border-t border-slate-200 pt-3">
                              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                                Volunteer roster
                              </p>
                              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                                {registrations.map((registration) => (
                                  <div key={registration.id} className="rounded-xl bg-white p-3">
                                    <p className="text-sm font-bold">{registration.role_name}</p>
                                    <p className="mt-1 text-xs text-slate-600">
                                      Availability: {registration.availability}
                                    </p>
                                    {(registration.volunteer_name || registration.volunteer_contact) && (
                                      <p className="mt-1 text-xs text-slate-600">
                                        {registration.volunteer_name}
                                        {registration.volunteer_name && registration.volunteer_contact
                                          ? ' · '
                                          : ''}
                                        {registration.volunteer_contact}
                                      </p>
                                    )}
                                    <p className="mt-1 text-xs font-semibold text-slate-600">
                                      {registration.status}
                                    </p>
                                    <label className="mt-2 block text-xs font-bold text-slate-600">
                                      Update status
                                      <select
                                        value={registration.status}
                                        onChange={(event) =>
                                          updateSignupStatus(
                                            registration.id,
                                            event.target.value as VolunteerSignup['status'],
                                          )
                                            .then(refreshCommunityData)
                                            .catch((error) => setNotice(error.message))
                                        }
                                        className="mt-1 block rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm"
                                      >
                                        {[
                                          'Pending',
                                          'Received',
                                          'Accepted',
                                          'Rejected',
                                          'Canceled',
                                          'Completed',
                                          'Registered',
                                          'Confirmed',
                                        ].map((status) => (
                                          <option key={status}>{status}</option>
                                        ))}
                                      </select>
                                    </label>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          {pledges.length > 0 && (
                            <div className="mt-4 border-t border-slate-200 pt-3">
                              <p className="text-xs font-bold uppercase tracking-wide text-slate-600">
                                Community pledges
                              </p>
                              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                                {pledges.map((pledge) => (
                                  <div key={pledge.id} className="rounded-xl bg-white p-3">
                                    <p className="text-sm font-bold">{pledge.contribution_type}</p>
                                    {(pledge.contributor_name || pledge.contributor_contact) && (
                                      <p className="mt-1 text-xs text-slate-600">
                                        {pledge.contributor_name}
                                        {pledge.contributor_name && pledge.contributor_contact ? ' · ' : ''}
                                        {pledge.contributor_contact}
                                      </p>
                                    )}
                                    {pledge.details && (
                                      <p className="mt-1 text-xs text-slate-600">{pledge.details}</p>
                                    )}
                                    <p className="mt-1 text-xs font-semibold text-slate-600">
                                      {pledge.status}
                                    </p>
                                    <label className="mt-2 block text-xs font-bold text-slate-600">
                                      Update status
                                      <select
                                        value={pledge.status}
                                        onChange={(event) =>
                                          updateContributionStatus(
                                            pledge.id,
                                            event.target.value as ContributionStatus,
                                          )
                                            .then(refreshCommunityData)
                                            .catch((error) => setNotice(error.message))
                                        }
                                        className="mt-1 block rounded-lg border border-slate-200 bg-white px-2 py-2 text-sm"
                                      >
                                        {[
                                          'Pending',
                                          'Received',
                                          'Accepted',
                                          'Rejected',
                                          'Canceled',
                                          'Completed',
                                          'Pledged',
                                          'Confirmed',
                                        ].map((status) => (
                                          <option key={status}>{status}</option>
                                        ))}
                                      </select>
                                    </label>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </article>
                      )
                    })}
                  </div>
                ) : (
                  <div className="mt-5 rounded-2xl border border-dashed border-slate-200 px-5 py-8 text-center">
                    <CalendarDays className="mx-auto text-slate-600" />
                    <p className="mt-2 font-bold">You haven’t organized a program yet.</p>
                    <p className="mt-1 text-sm text-slate-600">
                      Create an event to invite volunteers and coordinate community support.
                    </p>
                    <button
                      onClick={() => setFeatureMode('activity')}
                      className="mt-4 rounded-xl bg-civic px-4 py-2.5 text-sm font-bold text-white"
                    >
                      Organize your first program
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
        {!isAdmin && showMyDashboard && (
          <SubmissionTracker
            initialToken={trackingToken}
            savedCodes={savedPledgeCodes}
            onTokenChange={saveTrackingToken}
          />
        )}
        {!isAdmin && !showMyDashboard && (
          <section
            id="activities"
            className="mx-auto mt-4 max-w-[1560px] rounded-[2rem] bg-white px-5 py-12 shadow-sm sm:px-8 sm:py-16 lg:px-12"
          >
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-sm font-bold uppercase tracking-[.16em] text-slate-600">Help needed now</p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-600 sm:text-4xl">
                  Active causes
                </h2>
                <p className="mt-3 max-w-2xl text-slate-600">
                  Community organizations create the activities. You choose where your time, skills, and
                  donations can matter most.
                </p>
              </div>
              <span className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-600">
                <Users size={17} />
                {communityActivities.length} opportunities
              </span>
            </div>
            <div className="mt-8 flex gap-2 overflow-x-auto pb-2">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => setActiveCategory(category)}
                  className={`min-h-11 whitespace-nowrap rounded-full border border-slate-200 px-4 py-2 text-sm font-bold transition ${activeCategory === category ? 'bg-[#102847] text-white' : 'bg-white text-slate-600 hover:bg-[#F5B33D]'}`}
                >
                  {category}
                </button>
              ))}
            </div>
            <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {displayed.map((activity) => (
                <ActivityCard
                  key={activity.id}
                  activity={activity}
                  onContribute={() => contribute(activity)}
                  onVolunteer={() => {
                    setVolunteerActivity(activity)
                    setFeatureMode('volunteer')
                  }}
                />
              ))}
            </div>
            <button
              onClick={() => setFeatureMode('activity')}
              className="mt-6 rounded-xl bg-civic px-5 py-3 font-bold text-white"
            >
              Post an activity
            </button>
          </section>
        )}
        {!isAdmin && !showMyDashboard && (
          <SubmissionTracker
            initialToken={trackingToken}
            savedCodes={savedPledgeCodes}
            onTokenChange={saveTrackingToken}
          />
        )}
        {!isAdmin && !showMyDashboard && (
          <section
            id="coordination"
            className="mx-auto mt-4 max-w-[1560px] rounded-[2rem] bg-[#ffffff] px-5 py-12 sm:px-8 sm:py-16 lg:px-12"
          >
            <div className="mx-auto max-w-7xl">
              <p className="text-sm font-bold uppercase tracking-[.16em] text-civic">Community response</p>
              <h2 className="mt-2 text-3xl font-extrabold">Coordinate people, supplies, and safe travel.</h2>
              <div className="mt-7 grid gap-5 lg:grid-cols-3">
                <article className="rounded-[1.75rem] border border-white/80 bg-white p-5 shadow-lg shadow-slate-900/10">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold">Supply drop-offs</h3>
                    <PackagePlus className="text-civic" />
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    Food, clothing, and medical stock by location.
                  </p>
                  <div className="mt-4 space-y-3">
                    {supplyPoints.length ? (
                      supplyPoints.map((point) => (
                        <div key={point.id} className="rounded-xl bg-white p-3">
                          <div className="flex justify-between gap-2">
                            <b>{point.item_name}</b>
                            <span className="text-xs font-bold text-slate-600">{point.category}</span>
                          </div>
                          <p className="mt-1 text-sm text-slate-600">
                            {point.quantity} {point.unit} · {point.location}
                          </p>
                          {user?.id === point.manager_id && (
                            <div className="mt-2 flex items-center gap-2">
                              <button
                                aria-label="Reduce stock"
                                onClick={() =>
                                  updateSupplyQuantity(point, Math.max(0, point.quantity - 1))
                                    .then(refreshCommunityData)
                                    .catch((error) => setNotice(error.message))
                                }
                                className="rounded-lg bg-white px-3 py-1 text-sm font-bold shadow-sm"
                              >
                                −
                              </button>
                              <span className="text-xs text-slate-600">Update stock</span>
                              <button
                                aria-label="Increase stock"
                                onClick={() =>
                                  updateSupplyQuantity(point, point.quantity + 1)
                                    .then(refreshCommunityData)
                                    .catch((error) => setNotice(error.message))
                                }
                                className="rounded-lg bg-white px-3 py-1 text-sm font-bold shadow-sm"
                              >
                                +
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="py-3 text-sm text-slate-600">No supply points posted yet.</p>
                    )}
                  </div>
                  <button
                    onClick={() => setFeatureMode('supply')}
                    className="mt-4 rounded-xl bg-white px-4 py-2 text-sm font-bold text-slate-600"
                  >
                    Add inventory / drop-off
                  </button>
                </article>
                <article className="rounded-[1.75rem] border border-white/80 bg-white p-5 shadow-lg shadow-slate-900/10">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold">Transport & evacuation</h3>
                    <LocateFixed className="text-civic" />
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    Share requests so drivers and response teams can match.
                  </p>
                  <div className="mt-4 space-y-3">
                    {communityRequests.length ? (
                      communityRequests.map((request) => (
                        <div key={request.id} className="rounded-xl bg-white p-3">
                          <div className="flex justify-between gap-2">
                            <b>{request.title}</b>
                            <span className="text-xs font-bold text-slate-600">{request.status}</span>
                          </div>
                          <p className="mt-1 text-sm text-slate-600">
                            {request.request_type} · {request.people_count} people · {request.pickup_location}
                            {request.destination ? ` → ${request.destination}` : ''}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">{request.description}</p>
                          <div className="mt-2 space-y-1">
                            {requestMatches
                              .filter((match) => match.request_id === request.id)
                              .map((match) => (
                                <div key={match.id} className="text-xs text-slate-600">
                                  <p>
                                    {match.resource_type} · capacity {match.capacity} · {match.availability}
                                  </p>
                                  {match.responder_contact && <p>Contact: {match.responder_contact}</p>}
                                </div>
                              ))}
                          </div>
                          {request.requester_contact && (
                            <p className="mt-1 text-xs font-semibold text-slate-600">
                              Requester contact: {request.requester_contact}
                            </p>
                          )}
                          <button
                            onClick={() => {
                              setMatchRequest(request)
                              setFeatureMode('match')
                            }}
                            className="mt-2 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-slate-600 shadow-sm"
                          >
                            Offer vehicle or response team
                          </button>
                        </div>
                      ))
                    ) : (
                      <p className="py-3 text-sm text-slate-600">No open requests posted yet.</p>
                    )}
                  </div>
                  <button
                    onClick={() => setFeatureMode('request')}
                    className="mt-4 rounded-xl bg-white px-4 py-2 text-sm font-bold text-slate-600"
                  >
                    Request transport or evacuation help
                  </button>
                </article>
                <article className="rounded-[1.75rem] border border-white/80 bg-white p-5 shadow-lg shadow-slate-900/10">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold">My volunteer tasks</h3>
                    <Users className="text-civic" />
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    Your selected role, availability, and registration status.
                  </p>
                  {user ? (
                    <div className="mt-4 space-y-3">
                      {signups.length ? (
                        signups.map((item) => (
                          <div key={item.id} className="rounded-xl bg-white p-3">
                            <b>
                              {communityActivities.find((a) => a.id === item.activity_id)?.title ??
                                'Community activity'}
                            </b>
                            <p className="mt-1 text-sm text-slate-600">
                              {item.role_name} · {item.availability}
                            </p>
                            <span className="mt-2 inline-block rounded-full bg-white px-2.5 py-1 text-xs font-bold text-slate-600">
                              {item.status}
                            </span>
                            {['Accepted', 'Confirmed'].includes(item.status) && (
                              <button
                                onClick={() =>
                                  updateSignupStatus(item.id, 'Completed')
                                    .then(refreshCommunityData)
                                    .catch((error) => setNotice(error.message))
                                }
                                className="ml-2 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-600 shadow-sm"
                              >
                                Mark completed
                              </button>
                            )}
                          </div>
                        ))
                      ) : (
                        <p className="py-3 text-sm text-slate-600">
                          You have no volunteer registrations yet.
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="mt-4 text-sm text-slate-600">
                      Volunteer registrations can be submitted without an account. Anonymous registrations are
                      not linked to a personal dashboard.
                    </p>
                  )}
                </article>
              </div>
            </div>
          </section>
        )}
        {!isAdmin && !showMyDashboard && (
          <section
            id="how-it-works"
            className="mx-auto mt-4 max-w-[1560px] rounded-[2rem] bg-[#ffffff] px-5 py-12 sm:px-8 sm:py-16 lg:px-12"
          >
            <div className="mx-auto max-w-7xl">
              <div className="max-w-2xl">
                <p className="text-sm font-bold uppercase tracking-[.16em] text-civic">Simple by design</p>
                <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Community coordination that feels human.
                </h2>
              </div>
              <div className="mt-8 grid gap-4 md:grid-cols-3">
                <div className="rounded-[1.75rem] border border-white/80 bg-white p-6 shadow-lg shadow-slate-900/10">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-white font-extrabold text-civic">
                    1
                  </span>
                  <h3 className="mt-5 font-extrabold">Organizations post a need</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Verified groups create activities with clear locations, schedules, and needed support.
                  </p>
                </div>
                <div className="rounded-[1.75rem] border border-white/80 bg-white p-6 shadow-lg shadow-slate-900/10">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F5B33D] font-extrabold text-slate-600">
                    2
                  </span>
                  <h3 className="mt-5 font-extrabold">Residents choose a cause</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Volunteer, donate food or clothing, offer medical supplies, or provide transport.
                  </p>
                </div>
                <div className="rounded-[1.75rem] border border-white/80 bg-white p-6 shadow-lg shadow-slate-900/10">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-white font-extrabold text-slate-600">
                    3
                  </span>
                  <h3 className="mt-5 font-extrabold">Everyone sees the impact</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">
                    Pledges and activities are organized in one place, ready for real-world action.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}
        {user && !isAdmin && showMyDashboard && (
          <section id="my-impact" className="bg-[#102847] px-5 py-14 text-white sm:py-20 lg:px-8">
            <div className="mx-auto max-w-7xl">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-sm font-bold uppercase tracking-[.16em] text-white">My impact</p>
                  <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">Your bayanihan, {firstName}.</h2>
                  <p className="mt-2 text-slate-600">
                    These are the ways you’ve chosen to support the community.
                  </p>
                </div>
                <button
                  onClick={() =>
                    document.getElementById('activities')?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="inline-flex w-fit items-center gap-2 rounded-xl bg-sun px-4 py-3 text-sm font-extrabold text-[#102847]"
                >
                  <PackagePlus size={17} /> Find another cause
                </button>
              </div>
              <div className="mt-8 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-white/10 p-5">
                  <HandHeart className="text-sun" />
                  <p className="mt-5 text-3xl font-extrabold">{contributions.length}</p>
                  <p className="text-sm text-white/80">Pledges made</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-5">
                  <Clock3 className="text-white" />
                  <p className="mt-5 text-3xl font-extrabold">
                    {
                      contributions.filter(
                        (item) => !['Completed', 'Canceled', 'Rejected'].includes(item.status),
                      ).length
                    }
                  </p>
                  <p className="text-sm text-white/80">In progress</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-5">
                  <CircleDollarSign className="text-white" />
                  <p className="mt-5 text-3xl font-extrabold">
                    {contributions.filter((item) => item.status === 'Completed').length}
                  </p>
                  <p className="text-sm text-white/80">Completed</p>
                </div>
              </div>
              <div className="mt-5 rounded-3xl bg-white p-5 text-slate-600 sm:p-6">
                <h3 className="font-extrabold">My recent contributions</h3>
                {contributions.length ? (
                  <div className="mt-4 divide-y divide-stone-100">
                    {contributions.map((item) => (
                      <div key={item.id} className="flex items-center gap-3 py-4">
                        <span className="grid h-10 w-10 place-items-center rounded-xl bg-white text-civic">
                          <HandHeart size={18} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold">{item.activity_title}</p>
                          <p className="text-sm text-slate-600">{item.contribution_type}</p>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#F5B33D] px-2.5 py-1 text-xs font-bold text-slate-600">
                          {item.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-10 text-center">
                    <HandHeart className="mx-auto text-slate-600" />
                    <p className="mt-3 font-bold">Your impact starts with one pledge.</p>
                    <p className="mt-1 text-sm text-slate-600">
                      Choose an activity above and let your community know you can help.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
      </main>
      {!isAdmin && (
        <footer className="mx-auto mt-4 max-w-[1560px] rounded-t-[2rem] bg-[#102847] px-5 py-8 text-white lg:px-8">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 text-sm sm:flex-row sm:items-center">
            <p className="font-extrabold text-white">
              LingkodBayan <span className="font-normal text-white/80">· Bayanihan made visible.</span>
            </p>
            <p className="text-white/80">For communities that care for one another.</p>
            <p className="font-extrabold text-white">
              Developers:{' '}
              <span className="font-normal text-white/80">
                · Andoy, Cahapay, Derigay, Napal, Novo, Valmera.
              </span>
            </p>
          </div>
        </footer>
      )}
      {authMode && <AuthModal onClose={() => setAuthMode(null)} onSuccess={setNotice} />}
      {featureMode && (
        <FeatureForm
          mode={featureMode}
          activity={volunteerActivity}
          request={matchRequest}
          isAdmin={isAdmin}
          requireContact={!user}
          onClose={() => setFeatureMode(null)}
          onSaved={(message) => {
            setNotice(message)
            refreshCommunityData()
          }}
        />
      )}
      {selectedActivity && (
        <PledgeModal
          activity={selectedActivity}
          onClose={() => setSelectedActivity(null)}
          requireContact={!user}
          onComplete={(message, token) => {
            saveTrackingToken(token, selectedActivity.title)
            setNotice(`${message} Tracking code: ${token}`)
            if (user) {
              fetchContributions()
                .then(setContributions)
                .catch((error: Error) => setNotice(`${message} Tracking code: ${token}. ${error.message}`))
            }
          }}
        />
      )}
      {notice && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 flex max-w-[calc(100%-2rem)] -translate-x-1/2 items-center gap-3 rounded-xl bg-[#102847] px-4 py-3 text-sm font-semibold text-white shadow-2xl"
        >
          <span>{notice}</span>
          <button onClick={() => setNotice('')} aria-label="Dismiss" className="shrink-0 text-white">
            <X size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
export default App
