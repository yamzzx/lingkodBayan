import type { AdminDashboardData } from '../../lib/supabase'

interface ReportRow {
  type: string
  title: string
  category: string
  details: string
  location: string
  destination: string
  people: string
  status: string
  created: string
}

function getReportRows(data: AdminDashboardData): ReportRow[] {
  const activityTitles = new Map(data.activities.map((activity) => [activity.id, activity.title]))
  return [
    ...data.requests.map((request) => ({
      type: 'Help request',
      title: request.title,
      category: request.request_type,
      details: request.description,
      location: request.pickup_location,
      destination: request.destination,
      people: String(request.people_count),
      status: request.status,
      created: request.created_at,
    })),
    ...data.contributions.map((contribution) => ({
      type: 'Donation',
      title: contribution.activity_title,
      category: contribution.contribution_type,
      details: contribution.donation_delivery ?? '',
      location: '',
      destination: '',
      people: '',
      status: contribution.status,
      created: contribution.created_at,
    })),
    ...data.signups.map((signup) => ({
      type: 'Volunteer',
      title: activityTitles.get(signup.activity_id) ?? 'Community activity',
      category: signup.role_name,
      details: signup.availability,
      location: '',
      destination: '',
      people: '1',
      status: signup.status,
      created: signup.created_at,
    })),
  ].sort((first, second) => second.created.localeCompare(first.created))
}

function downloadFile(content: BlobPart, type: string, extension: string) {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = `lingkodbayan-report-${new Date().toISOString().slice(0, 10)}.${extension}`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function exportReportCsv(data: AdminDashboardData) {
  const rows = getReportRows(data)
  const fields: Array<keyof ReportRow> = [
    'type',
    'title',
    'category',
    'details',
    'location',
    'destination',
    'people',
    'status',
    'created',
  ]
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`
  const csv = [
    fields.map(escape).join(','),
    ...rows.map((row) => fields.map((field) => escape(row[field])).join(',')),
  ].join('\r\n')
  downloadFile(`\uFEFF${csv}`, 'text/csv;charset=utf-8', 'csv')
}

function ascii(value: string) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\x20-\x7e]/g, '?')
}

function pdfEscape(value: string) {
  return ascii(value).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
}

function createPdf(lines: string[]) {
  const pages: string[][] = []
  for (let index = 0; index < lines.length; index += 46) pages.push(lines.slice(index, index + 46))
  const objects: string[] = []
  const pageIds = pages.map((_, index) => 4 + index * 2 + 1)
  objects[1] = '<< /Type /Catalog /Pages 2 0 R >>'
  objects[2] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`
  objects[3] = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'

  pages.forEach((pageLines, pageIndex) => {
    const contentId = 4 + pageIndex * 2
    const pageId = contentId + 1
    const commands = [
      'BT',
      '/F1 10 Tf',
      '50 790 Td',
      '15 TL',
      ...pageLines.flatMap((line, index) => [
        `(${pdfEscape(line).slice(0, 110)}) Tj`,
        ...(index < pageLines.length - 1 ? ['T*'] : []),
      ]),
      'ET',
    ].join('\n')
    const length = new TextEncoder().encode(commands).length
    objects[contentId] = `<< /Length ${length} >>\nstream\n${commands}\nendstream`
    objects[pageId] =
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`
  })

  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = new TextEncoder().encode(pdf).length
    pdf += `${id} 0 obj\n${objects[id]}\nendobj\n`
  }
  const xrefOffset = new TextEncoder().encode(pdf).length
  pdf += `xref\n0 ${objects.length}\n0000000000 65535 f \n`
  for (let id = 1; id < objects.length; id += 1) {
    pdf += `${String(offsets[id]).padStart(10, '0')} 00000 n \n`
  }
  pdf += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
  return pdf
}

export function exportReportPdf(data: AdminDashboardData) {
  const rows = getReportRows(data)
  const completedDonations = data.contributions.filter((item) => item.status === 'Completed').length
  const openRequests = data.requests.filter((item) => item.status === 'Open').length
  const lines = [
    'LINGKODBAYAN COMMUNITY REPORT',
    `Generated: ${new Date().toLocaleString()}`,
    '',
    'SUMMARY',
    `Help requests: ${data.requests.length} total; ${openRequests} open`,
    `Donations: ${data.contributions.length} total; ${completedDonations} completed`,
    `Volunteer registrations: ${data.signups.length} total`,
    '',
    'RECORDS',
    ...rows.map((row) => `${row.type} | ${row.title} | ${row.category} | ${row.status} | ${row.created}`),
  ]
  downloadFile(createPdf(lines), 'application/pdf', 'pdf')
}
