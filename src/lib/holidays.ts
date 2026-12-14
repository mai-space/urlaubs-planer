import { addDays, format } from 'date-fns'
import type { BundeslandCode, Holiday } from '../types'

const cache = new Map<string, Holiday[]>()

/** Gaußsche Osterformel (Gregorianisch) → Ostersonntag. */
function easterSunday(year: number): Date {
  const a = year % 19
  const b = Math.floor(year / 100)
  const c = year % 100
  const d = Math.floor(b / 4)
  const e = b % 4
  const f = Math.floor((b + 8) / 25)
  const g = Math.floor((b - f + 1) / 3)
  const h = (19 * a + b - d - g + 15) % 30
  const i = Math.floor(c / 4)
  const k = c % 4
  const l = (32 + 2 * e + 2 * i - h - k) % 7
  const m = Math.floor((a + 11 * h + 22 * l) / 451)
  const month = Math.floor((h + l - 7 * m + 114) / 31)
  const day = ((h + l - 7 * m + 114) % 31) + 1
  return new Date(year, month - 1, day)
}

function d(year: number, month: number, day: number): string {
  return format(new Date(year, month - 1, day), 'yyyy-MM-dd')
}

function fromEaster(year: number, offset: number): string {
  return format(addDays(easterSunday(year), offset), 'yyyy-MM-dd')
}

type Rule = {
  name: string
  date: (year: number) => string
  states?: BundeslandCode[] // undefined = bundesweit
}

const RULES: Rule[] = [
  { name: 'Neujahr', date: (y) => d(y, 1, 1) },
  { name: 'Heilige Drei Könige', date: (y) => d(y, 1, 6), states: ['BW', 'BY', 'ST'] },
  { name: 'Internationaler Frauentag', date: (y) => d(y, 3, 8), states: ['BE', 'MV'] },
  { name: 'Karfreitag', date: (y) => fromEaster(y, -2) },
  { name: 'Ostermontag', date: (y) => fromEaster(y, 1) },
  { name: 'Maifeiertag', date: (y) => d(y, 5, 1) },
  { name: 'Christi Himmelfahrt', date: (y) => fromEaster(y, 39) },
  { name: 'Pfingstmontag', date: (y) => fromEaster(y, 50) },
  {
    name: 'Fronleichnam',
    date: (y) => fromEaster(y, 60),
    states: ['BW', 'BY', 'HE', 'NW', 'RP', 'SL'],
  },
  { name: 'Mariä Himmelfahrt', date: (y) => d(y, 8, 15), states: ['SL', 'BY'] },
  { name: 'Weltkindertag', date: (y) => d(y, 9, 20), states: ['TH'] },
  { name: 'Tag der Deutschen Einheit', date: (y) => d(y, 10, 3) },
  {
    name: 'Reformationstag',
    date: (y) => d(y, 10, 31),
    states: ['BB', 'HB', 'HH', 'MV', 'NI', 'SN', 'ST', 'SH', 'TH'],
  },
  { name: 'Allerheiligen', date: (y) => d(y, 11, 1), states: ['BW', 'BY', 'NW', 'RP', 'SL'] },
  { name: 'Buß- und Bettag', date: (y) => busUndBettag(y), states: ['SN'] },
  { name: '1. Weihnachtstag', date: (y) => d(y, 12, 25) },
  { name: '2. Weihnachtstag', date: (y) => d(y, 12, 26) },
]

/** Buß- und Bettag: Mittwoch vor dem 23. November. */
function busUndBettag(year: number): string {
  const ref = new Date(year, 10, 22) // 22.11.
  const day = ref.getDay() // 0 So … 6 Sa
  const offset = (day + 4) % 7 // days since Wednesday
  return format(addDays(ref, -offset), 'yyyy-MM-dd')
}

export function getPublicHolidays(year: number, bundesland: BundeslandCode): Holiday[] {
  const key = `${year}-${bundesland}`
  const hit = cache.get(key)
  if (hit) return hit

  const holidays = RULES.filter((r) => !r.states || r.states.includes(bundesland)).map((r) => ({
    date: r.date(year),
    name: r.name,
  }))

  // Bayern: Mariä Himmelfahrt gilt nicht flächendeckend in allen Gemeinden —
  // für Planungszwecke behalten wir den Feiertag (häufig frei / schulfrei).
  cache.set(key, holidays)
  return holidays
}

export function holidaySet(holidays: Holiday[]): Set<string> {
  return new Set(holidays.map((h) => h.date))
}

export function holidayNameMap(holidays: Holiday[]): Map<string, string> {
  return new Map(holidays.map((h) => [h.date, h.name]))
}
