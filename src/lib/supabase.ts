import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = url && anonKey ? createClient(url, anonKey) : null

const setupMessage =
  'The community database is not fully set up yet. Run all SQL migrations in supabase/migrations in the Supabase SQL Editor, then refresh this page.'

function readableDatabaseError(error: { code?: string; message: string }) {
  if (/failed to fetch|network request failed|load failed|fetch failed/i.test(error.message)) {
    return new Error(
      'Could not reach the Supabase service. Check your internet connection, confirm the Supabase project is active, and verify that VITE_SUPABASE_URL points to that project. Restart the dev server after changing environment values.',
    )
  }
  if (
    error.code === 'PGRST205' ||
    error.code === '42P01' ||
    error.message.includes('Could not find the table')
  ) {
    return new Error(setupMessage)
  }
  return new Error(error.message)
}

export type ActivityCategory =
  | 'Donation Drives'
  | 'Community Service'
  | 'Outreach Program'
  | 'Educational service'
  | 'Offered Service'
  | 'Volunteer'
  | 'Food'
  | 'Clothing'
  | 'Medical'
  | 'Transport'
  | 'Evacuation'
  | 'Community'
export type ActivityReviewStatus = 'Pending' | 'Accepted' | 'Rejected'
export type ContributionStatus =
  'Pending' | 'Received' | 'Accepted' | 'Rejected' | 'Canceled' | 'Pledged' | 'Confirmed' | 'Completed'
export type VolunteerStatus =
  'Pending' | 'Received' | 'Accepted' | 'Rejected' | 'Canceled' | 'Completed' | 'Registered' | 'Confirmed'

export interface CommunityActivity {
  id: string
  organizer_id?: string | null
  title: string
  organization_name: string
  category: ActivityCategory
  description: string
  location: string
  schedule: string
  starts_at?: string | null
  needed: string
  participants_count: number
  image_tone: string
  is_active?: boolean
  review_status?: ActivityReviewStatus
  organizer_contact?: string | null
  created_at?: string
}

export interface Contribution {
  id: string
  activity_title: string
  contribution_type: string
  status: ContributionStatus
  created_at: string
  contributor_name?: string | null
  contributor_contact?: string | null
  donation_delivery?: 'Pickup requested' | 'Self delivery' | null
}

export interface OrganizerContribution extends Contribution {
  activity_id: string
  details: string
}

export interface SubmissionContact {
  name: string
  contact: string
}

export interface SubmissionUpdate {
  source: 'pledge' | 'volunteer' | 'activity'
  activity_title: string | null
  status: string
  message: string
  created_at: string
}

export interface VolunteerSignup {
  id: string
  activity_id: string
  role_name: string
  availability: string
  status: VolunteerStatus
  created_at: string
  volunteer_name?: string | null
  volunteer_contact?: string | null
}

export interface CommunityRequest {
  id: string
  request_type: 'Transport' | 'Evacuation'
  title: string
  description: string
  pickup_location: string
  destination: string
  people_count: number
  requester_contact: string
  status: 'Open' | 'Matched' | 'Resolved'
  created_at: string
}

export interface RequestMatch {
  id: string
  request_id: string
  resource_type: string
  capacity: number
  availability: string
  responder_contact: string
  status: 'Offered' | 'Assigned' | 'Completed'
}

export interface SupplyPoint {
  id: string
  manager_id: string
  category: 'Food' | 'Clothing' | 'Medical'
  item_name: string
  location: string
  quantity: number
  unit: string
  updated_at: string
}

export interface AdminDashboardData {
  activities: CommunityActivity[]
  signups: VolunteerSignup[]
  requests: CommunityRequest[]
  supplies: SupplyPoint[]
  contributions: Contribution[]
}

export interface PublicImpactSummary {
  total_pledges: number
  confirmed_pledges: number
  completed_pledges: number
}

const activityColumns =
  'id, organizer_id, title, organization_name, category, description, location, schedule, starts_at, needed, participants_count, image_tone, is_active, review_status, organizer_contact, created_at'

export async function fetchAdminDashboardData(): Promise<AdminDashboardData> {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const [activities, signups, requests, supplies, contributions] = await Promise.all([
    supabase.from('activities').select(activityColumns).order('created_at', { ascending: false }),
    supabase
      .from('volunteer_signups')
      .select(
        'id, activity_id, role_name, availability, status, created_at, volunteer_name, volunteer_contact',
      )
      .order('created_at', { ascending: false }),
    supabase.from('community_requests').select('*').order('created_at', { ascending: false }),
    supabase.from('supply_points').select('*').order('updated_at', { ascending: false }),
    supabase
      .from('contributions')
      .select(
        'id, activity_title, contribution_type, status, created_at, contributor_name, contributor_contact, donation_delivery',
      )
      .order('created_at', { ascending: false }),
  ])
  for (const result of [activities, signups, requests, supplies, contributions]) {
    if (result.error) throw readableDatabaseError(result.error)
  }
  return {
    activities: (activities.data ?? []) as CommunityActivity[],
    signups: (signups.data ?? []) as VolunteerSignup[],
    requests: (requests.data ?? []) as CommunityRequest[],
    supplies: (supplies.data ?? []) as SupplyPoint[],
    contributions: (contributions.data ?? []) as Contribution[],
  }
}

export async function setCommunityRequestStatus(requestId: string, status: CommunityRequest['status']) {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const { error } = await supabase.from('community_requests').update({ status }).eq('id', requestId)
  if (error) throw readableDatabaseError(error)
}

export async function createActivity(
  input: Pick<
    CommunityActivity,
    | 'title'
    | 'organization_name'
    | 'category'
    | 'description'
    | 'location'
    | 'schedule'
    | 'starts_at'
    | 'needed'
    | 'organizer_contact'
    | 'review_status'
  >,
) {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const { error } = await supabase.from('activities').insert(input)
  if (error) throw readableDatabaseError(error)
}

export async function fetchMyActivities(userId: string): Promise<CommunityActivity[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('activities')
    .select(activityColumns)
    .eq('organizer_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw readableDatabaseError(error)
  return data as CommunityActivity[]
}

export async function setActivityActive(activityId: string, isActive: boolean) {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const { error } = await supabase.from('activities').update({ is_active: isActive }).eq('id', activityId)
  if (error) throw readableDatabaseError(error)
}

export async function reviewActivity(activityId: string, status: Exclude<ActivityReviewStatus, 'Pending'>) {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const { error } = await supabase.rpc('review_community_activity', {
    p_activity_id: activityId,
    p_status: status,
  })
  if (error) throw readableDatabaseError(error)
}

export async function updateActivitySchedule(activityId: string, schedule: string, startsAt: string) {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const { error } = await supabase
    .from('activities')
    .update({ schedule, starts_at: startsAt })
    .eq('id', activityId)
  if (error) throw readableDatabaseError(error)
}

export async function fetchOrganizerSignups(activityIds: string[]): Promise<VolunteerSignup[]> {
  if (!supabase || activityIds.length === 0) return []
  const { data, error } = await supabase
    .from('volunteer_signups')
    .select('id, activity_id, role_name, availability, status, created_at, volunteer_name, volunteer_contact')
    .in('activity_id', activityIds)
    .order('created_at', { ascending: false })
  if (error) throw readableDatabaseError(error)
  return data as VolunteerSignup[]
}

export async function fetchOrganizerContributions(activityIds: string[]): Promise<OrganizerContribution[]> {
  if (!supabase || activityIds.length === 0) return []
  const { data, error } = await supabase
    .from('contributions')
    .select(
      'id, activity_id, activity_title, contribution_type, details, status, created_at, contributor_name, contributor_contact, donation_delivery',
    )
    .in('activity_id', activityIds)
    .order('created_at', { ascending: false })
  if (error) throw readableDatabaseError(error)
  return data as OrganizerContribution[]
}

export async function fetchMySignups(userId: string): Promise<VolunteerSignup[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('volunteer_signups')
    .select('id, activity_id, role_name, availability, status, created_at, volunteer_name, volunteer_contact')
    .eq('resident_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw readableDatabaseError(error)
  return data as VolunteerSignup[]
}

export async function signUpForRole(
  activity: CommunityActivity,
  roleName: string,
  availability: string,
  contact: SubmissionContact,
) {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const { data, error } = await supabase.rpc('create_tracked_volunteer_signup', {
    p_activity_id: activity.id,
    p_role_name: roleName,
    p_availability: availability,
    p_name: contact.name || null,
    p_contact: contact.contact || null,
  })
  if (error) throw readableDatabaseError(error)
  return data as string
}

export async function updateSignupStatus(signupId: string, status: VolunteerSignup['status']) {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const { error } = await supabase.from('volunteer_signups').update({ status }).eq('id', signupId)
  if (error) throw readableDatabaseError(error)
}

export async function fetchSupplyPoints(): Promise<SupplyPoint[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('supply_points')
    .select('*')
    .order('updated_at', { ascending: false })
  if (error) throw readableDatabaseError(error)
  return data as SupplyPoint[]
}

export async function addSupplyPoint(
  input: Pick<SupplyPoint, 'category' | 'item_name' | 'location' | 'quantity' | 'unit'>,
) {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const { error } = await supabase.from('supply_points').insert(input)
  if (error) throw readableDatabaseError(error)
}

export async function updateSupplyQuantity(point: SupplyPoint, quantity: number) {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const { error } = await supabase
    .from('supply_points')
    .update({ quantity, updated_at: new Date().toISOString() })
    .eq('id', point.id)
  if (error) throw readableDatabaseError(error)
}

export async function fetchCommunityRequests(): Promise<CommunityRequest[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('community_requests')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw readableDatabaseError(error)
  return data as CommunityRequest[]
}

export async function createCommunityRequest(
  input: Pick<
    CommunityRequest,
    | 'request_type'
    | 'title'
    | 'description'
    | 'pickup_location'
    | 'destination'
    | 'people_count'
    | 'requester_contact'
  >,
) {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const { error } = await supabase.from('community_requests').insert(input)
  if (error) throw readableDatabaseError(error)
}

export async function fetchRequestMatches(): Promise<RequestMatch[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('request_matches')
    .select('*')
    .order('created_at', { ascending: false })
  if (error) throw readableDatabaseError(error)
  return data as RequestMatch[]
}

export async function offerRequestMatch(
  requestId: string,
  resourceType: string,
  capacity: number,
  availability: string,
  responderContact: string,
) {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const { error } = await supabase.from('request_matches').insert({
    request_id: requestId,
    resource_type: resourceType,
    capacity,
    availability,
    responder_contact: responderContact,
  })
  if (error) throw readableDatabaseError(error)
}

export async function fetchActivities(): Promise<CommunityActivity[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('activities')
    .select(activityColumns)
    .eq('is_active', true)
    .eq('review_status', 'Accepted')
    .order('starts_at', { ascending: true })
  if (error) throw readableDatabaseError(error)
  return data as CommunityActivity[]
}

export async function fetchPublicImpactSummary(): Promise<PublicImpactSummary | null> {
  if (!supabase) return null
  const { data, error } = await supabase.rpc('get_public_impact_summary')
  if (error) throw readableDatabaseError(error)
  const summary = Array.isArray(data) ? data[0] : data
  return summary as PublicImpactSummary | null
}

export async function fetchContributions(): Promise<Contribution[]> {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('contributions')
    .select(
      'id, activity_title, contribution_type, status, created_at, contributor_name, contributor_contact, donation_delivery',
    )
    .order('created_at', { ascending: false })
  if (error) throw readableDatabaseError(error)
  return data as Contribution[]
}

export async function updateContributionStatus(contributionId: string, status: ContributionStatus) {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const { data, error } = await supabase
    .from('contributions')
    .update({ status })
    .eq('id', contributionId)
    .select('id')
    .maybeSingle()
  if (error) throw readableDatabaseError(error)
  if (!data) {
    throw new Error(
      'The pledge status was not changed. Apply the latest migration in supabase/migrations and make sure you are signed in with an administrator account.',
    )
  }
}

export async function fetchSubmissionUpdates(trackingToken: string): Promise<SubmissionUpdate[]> {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const { data, error } = await supabase.rpc('get_submission_updates', {
    p_tracking_token: trackingToken,
  })
  if (error) throw readableDatabaseError(error)
  return (data ?? []) as SubmissionUpdate[]
}

export async function cancelTrackedSubmission(trackingToken: string, source: 'pledge' | 'volunteer') {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const { data, error } = await supabase.rpc('cancel_tracked_submission', {
    p_tracking_token: trackingToken,
    p_source: source,
  })
  if (error) throw readableDatabaseError(error)
  if (!data) {
    throw new Error(
      'This submission can no longer be canceled. Its status may have changed; refresh the updates and try again.',
    )
  }
}

export async function pledgeContribution(
  activity: CommunityActivity,
  contributionType: string,
  details: string,
  contact: SubmissionContact,
  delivery: 'Pickup requested' | 'Self delivery' | null,
) {
  if (!supabase) throw new Error('Supabase is not configured yet.')
  const { data, error } = await supabase.rpc('create_tracked_pledge', {
    p_activity_id: activity.id,
    p_contribution_type: contributionType,
    p_details: details,
    p_name: contact.name || null,
    p_contact: contact.contact || null,
    p_delivery: delivery,
  })
  if (error) throw readableDatabaseError(error)
  return { trackingToken: data as string }
}
