import type { JobSite } from './api/types'

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

export function formatMoney(value: number | null | undefined): string {
  return value === null || value === undefined ? '' : money.format(value)
}

const pad = (n: number) => String(n).padStart(2, '0')

/** The local calendar day of a moment, as yyyy-MM-dd (what the API's work dates use). */
export function toDayString(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/** Today's local day, yyyy-MM-dd. */
export function today(now: Date = new Date()): string {
  return toDayString(now)
}

/** Adds whole days to a yyyy-MM-dd day. */
export function addDays(day: string, days: number): string {
  const [y, m, d] = day.slice(0, 10).split('-').map(Number)
  return toDayString(new Date(y, m - 1, d + days))
}

/**
 * A date-only value ("2026-12-19" or "2026-12-19T00:00:00") as a local Date at midnight, so it never
 * shifts a day in time zones west of UTC.
 */
export function parseDay(value: string): Date {
  const [y, m, d] = value.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

const dayFormat = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
const dateTimeFormat = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

/** "Sat, Dec 19" for a date-only value. */
export function formatDay(value: string | null | undefined): string {
  return value ? dayFormat.format(parseDay(value)) : ''
}

/** "Sat, Dec 19, 8:00 AM" for a moment (with an offset), in the phone's time zone. */
export function formatDateTime(value: string | null | undefined): string {
  return value ? dateTimeFormat.format(new Date(value)) : ''
}

export function formatNumber(value: number | null | undefined, unit?: string): string {
  if (value === null || value === undefined) return ''
  const text = Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')
  return unit ? `${text} ${unit}` : text
}

/** "123 Main St, Apt 2, Provo, UT 84606", leaving out what is missing. */
export function formatAddress(site: Pick<JobSite, 'streetAddress' | 'streetAddress2' | 'city' | 'state' | 'postalCode'>): string {
  const stateZip = [site.state, site.postalCode].filter(Boolean).join(' ')
  return [site.streetAddress, site.streetAddress2, site.city, stateZip].filter((part) => part && part.trim()).join(', ')
}

/** A link that opens the address in the phone's maps app (Google Maps' universal link). */
export function mapsUrl(site: Parameters<typeof formatAddress>[0]): string | null {
  const address = formatAddress(site)
  return address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}` : null
}

/** A tel: link for a phone number, keeping only + and digits. */
export function telUrl(phone: string | null | undefined): string | null {
  const digits = phone?.replace(/[^\d+]/g, '')
  return digits ? `tel:${digits}` : null
}

/** "+18015551234" as "(801) 555-1234"; anything else as given. */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return ''
  const match = /^\+?1?(\d{3})(\d{3})(\d{4})$/.exec(phone.replace(/[^\d+]/g, ''))
  return match ? `(${match[1]}) ${match[2]}-${match[3]}` : phone
}

const labels: Record<string, string> = {
  InProgress: 'In progress',
  NoShow: 'No show',
  PreWire: 'Pre-wire',
  InstallPay: 'Install pay',
  CommissionDeposit: 'Deposit commission',
  CommissionFinal: 'Final commission',
  InstallPerFoot: 'Per foot',
  InstallPerJob: 'Per job',
  InstallHourly: 'Hourly',
  SalesCommission: 'Sales commission',
  OnCompletion: 'On completion',
}

/** A readable label for an API code such as InProgress or NoShow. */
export function label(code: string | null | undefined): string {
  if (!code) return ''
  return labels[code] ?? code.replace(/([a-z])([A-Z])/g, '$1 $2')
}
