import {
  addDays,
  eachDayOfInterval,
  format,
  getDay,
  getMonth,
  getQuarter,
  isWeekend,
  parseISO,
  startOfDay,
} from 'date-fns'

export function iso(d: Date): string {
  return format(d, 'yyyy-MM-dd')
}

export function parse(isoDate: string): Date {
  return startOfDay(parseISO(isoDate))
}

export function daysBetweenInclusive(start: string, end: string): Date[] {
  return eachDayOfInterval({ start: parse(start), end: parse(end) })
}

export function isSatOrSun(d: Date): boolean {
  return isWeekend(d)
}

/** Mo=1 … Fr=5 */
export function isWorkdayCalendar(d: Date): boolean {
  const day = getDay(d)
  return day >= 1 && day <= 5
}

export function quarterOf(isoDate: string): 1 | 2 | 3 | 4 {
  return getQuarter(parse(isoDate)) as 1 | 2 | 3 | 4
}

export function monthOf(isoDate: string): number {
  return getMonth(parse(isoDate)) + 1
}

export function shiftIso(isoDate: string, days: number): string {
  return iso(addDays(parse(isoDate), days))
}

export function yearRange(year: number): { start: string; end: string } {
  return { start: `${year}-01-01`, end: `${year}-12-31` }
}
