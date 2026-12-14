import { addDays, differenceInCalendarDays, max as maxDate } from 'date-fns'
import type { Holiday, Person, PlanResult, VacationBlock } from '../types'
import {
  daysBetweenInclusive,
  iso,
  isWorkdayCalendar,
  parse,
  quarterOf,
  shiftIso,
  yearRange,
} from './dates'
import { getPublicHolidays, holidayNameMap, holidaySet } from './holidays'

type DayKind = 'free' | 'work'

function buildCalendar(
  year: number,
  holidays: Holiday[],
  fromIso?: string,
): Map<string, DayKind> {
  const { start, end } = yearRange(year)
  const from = fromIso && fromIso > start ? fromIso : start
  const free = holidaySet(holidays)
  const map = new Map<string, DayKind>()

  for (const d of daysBetweenInclusive(from, end)) {
    const key = iso(d)
    map.set(key, !isWorkdayCalendar(d) || free.has(key) ? 'free' : 'work')
  }
  return map
}

function stretchIfTaken(
  calendar: Map<string, DayKind>,
  taken: Set<string>,
  start: string,
  end: string,
): { totalDaysOff: number; spanStart: string; spanEnd: string } {
  let spanStart = start
  let spanEnd = end

  while (calendar.get(shiftIso(spanStart, -1)) === 'free' || taken.has(shiftIso(spanStart, -1))) {
    spanStart = shiftIso(spanStart, -1)
  }
  while (calendar.get(shiftIso(spanEnd, 1)) === 'free' || taken.has(shiftIso(spanEnd, 1))) {
    spanEnd = shiftIso(spanEnd, 1)
  }

  return {
    totalDaysOff: differenceInCalendarDays(parse(spanEnd), parse(spanStart)) + 1,
    spanStart,
    spanEnd,
  }
}

function workdaysInRange(calendar: Map<string, DayKind>, start: string, end: string): string[] {
  return daysBetweenInclusive(start, end)
    .map(iso)
    .filter((d) => calendar.get(d) === 'work')
}

function touchesHoliday(
  names: Map<string, string>,
  spanStart: string,
  spanEnd: string,
): string[] {
  return daysBetweenInclusive(spanStart, spanEnd)
    .map(iso)
    .map((d) => names.get(d))
    .filter((n): n is string => Boolean(n))
}

function evaluateWindow(
  calendar: Map<string, DayKind>,
  names: Map<string, string>,
  start: string,
  end: string,
  personIds: string[],
  kind: 'joint' | 'solo',
): VacationBlock | null {
  const needed = workdaysInRange(calendar, start, end)
  if (needed.length === 0 || needed.length > 12) return null

  const taken = new Set(needed)
  const { totalDaysOff, spanStart, spanEnd } = stretchIfTaken(calendar, taken, start, end)
  const efficiency = totalDaysOff / needed.length
  const holidayNames = [...new Set(touchesHoliday(names, spanStart, spanEnd))]
  const holidayAdjacent = holidayNames.length > 0

  // Plain weekend extensions without holidays must be longer trips
  if (!holidayAdjacent && needed.length < 4) return null
  if (efficiency < 1.5 && !holidayAdjacent) return null
  if (holidayAdjacent && efficiency < 1.8 && needed.length > 3) return null

  const bridgeDays = needed.filter((d) => {
    const prev = calendar.get(shiftIso(d, -1))
    const next = calendar.get(shiftIso(d, 1))
    return prev === 'free' || next === 'free'
  })

  const q = quarterOf(spanStart)
  let score =
    efficiency * 12 +
    holidayNames.length * 8 +
    bridgeDays.length * 2 +
    Math.min(totalDaysOff, 14) * 0.5 -
    Math.max(0, needed.length - 6) * 0.6

  // Prefer classic German bridge lengths (1–2 days for 4–5 off)
  if (holidayAdjacent && needed.length <= 2 && totalDaysOff >= 4) score += 10
  if (!holidayAdjacent && needed.length >= 5 && needed.length <= 10) score += 4
  if (kind === 'joint') score += 5

  return {
    id: `${kind}-${personIds.join('_')}-${spanStart}-${spanEnd}`,
    start: spanStart,
    end: spanEnd,
    vacationDaysUsed: needed.length,
    totalDaysOff,
    efficiency: Math.round(efficiency * 100) / 100,
    bridgeDays,
    holidayNames,
    quarter: q,
    personIds,
    score,
    kind,
  }
}

/** Windows around public holidays + a few longer leisure blocks. */
function candidateWindows(
  calendar: Map<string, DayKind>,
  holidays: Holiday[],
): Array<{ start: string; end: string }> {
  const windows: Array<{ start: string; end: string }> = []
  const days = [...calendar.keys()].sort()

  for (const h of holidays) {
    if (!calendar.has(h.date)) continue
    // look at a 11-day neighborhood around each holiday
    const center = h.date
    for (let back = 0; back <= 5; back++) {
      for (let forward = 0; forward <= 5; forward++) {
        const start = shiftIso(center, -back)
        const end = shiftIso(center, forward)
        if (!calendar.has(start) || !calendar.has(end)) continue
        const needed = workdaysInRange(calendar, start, end)
        if (needed.length >= 1 && needed.length <= 5) {
          windows.push({ start, end })
        }
      }
    }
  }

  // Longer distributed blocks: ~1 week starting on workdays near quarter midpoints
  const anchors = days.filter((d) => {
    const m = d.slice(5, 7)
    const day = d.slice(8, 10)
    return (
      calendar.get(d) === 'work' &&
      ['02', '04', '06', '07', '08', '10'].includes(m) &&
      (day === '01' || day === '08' || day === '15')
    )
  })
  for (const a of anchors) {
    for (const len of [5, 7, 8, 10, 12]) {
      const end = shiftIso(a, len - 1)
      if (calendar.has(end)) windows.push({ start: a, end })
    }
  }

  const seen = new Set<string>()
  return windows.filter((w) => {
    const k = `${w.start}:${w.end}`
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

function overlaps(a: VacationBlock, b: VacationBlock): boolean {
  return a.start <= b.end && b.start <= a.end
}

function pickDistributed(
  candidates: VacationBlock[],
  budget: number,
  maxBlocks: number,
): VacationBlock[] {
  const sorted = [...candidates].sort((a, b) => b.score - a.score)
  const picked: VacationBlock[] = []
  let used = 0
  const quarters = new Map<number, number>()

  const tryPick = (c: VacationBlock, enforceQuarterSpread: boolean) => {
    if (picked.length >= maxBlocks) return false
    if (used + c.vacationDaysUsed > budget) return false
    if (picked.some((p) => overlaps(p, c))) return false
    if (enforceQuarterSpread && (quarters.get(c.quarter) ?? 0) >= 2 && picked.length < maxBlocks - 1) {
      const missing = [1, 2, 3, 4].some((q) => (quarters.get(q) ?? 0) === 0)
      if (missing && c.holidayNames.length === 0) return false
    }
    // keep blocks at least ~10 days apart when both are short
    if (
      picked.some((p) => {
        const gap = Math.abs(differenceInCalendarDays(parse(p.start), parse(c.start)))
        return gap < 10 && p.vacationDaysUsed <= 2 && c.vacationDaysUsed <= 2
      })
    ) {
      return false
    }
    picked.push(c)
    used += c.vacationDaysUsed
    quarters.set(c.quarter, (quarters.get(c.quarter) ?? 0) + 1)
    return true
  }

  for (const c of sorted) tryPick(c, true)
  for (const c of sorted) tryPick(c, false)

  return picked.sort((a, b) => a.start.localeCompare(b.start))
}

function intersectCalendars(calendars: Map<string, DayKind>[]): Map<string, DayKind> {
  const keys = new Set<string>()
  calendars.forEach((c) => c.forEach((_, k) => keys.add(k)))
  const out = new Map<string, DayKind>()
  for (const k of [...keys].sort()) {
    const anyWork = calendars.some((c) => c.get(k) === 'work')
    out.set(k, anyWork ? 'work' : 'free')
  }
  return out
}

function mergeHolidayLists(list: Holiday[][]): Holiday[] {
  const map = new Map<string, Holiday>()
  for (const holidays of list) {
    for (const h of holidays) {
      if (!map.has(h.date)) map.set(h.date, h)
    }
  }
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date))
}

function mergeHolidayNames(list: Holiday[][]): Map<string, string> {
  return holidayNameMap(mergeHolidayLists(list))
}

export function planVacations(persons: Person[], year: number, today = new Date()): PlanResult {
  if (persons.length === 0) {
    return { year, blocks: [], remainingByPerson: {}, holidaysByPerson: {} }
  }

  const planningFrom =
    year > today.getFullYear()
      ? `${year}-01-01`
      : iso(maxDate([parse(`${year}-01-01`), addDays(today, 1)]))

  const holidaysByPerson: Record<string, Holiday[]> = {}
  const calendars = new Map<string, Map<string, DayKind>>()

  for (const p of persons) {
    const holidays = getPublicHolidays(year, p.bundesland)
    holidaysByPerson[p.id] = holidays
    calendars.set(p.id, buildCalendar(year, holidays, planningFrom))
  }

  const blocks: VacationBlock[] = []
  const remainingByPerson: Record<string, number> = Object.fromEntries(
    persons.map((p) => [p.id, p.vacationDays]),
  )

  if (persons.length >= 2) {
    const jointCal = intersectCalendars(persons.map((p) => calendars.get(p.id)!))
    const jointHolidays = mergeHolidayLists(persons.map((p) => holidaysByPerson[p.id]))
    const names = mergeHolidayNames(persons.map((p) => holidaysByPerson[p.id]))
    const jointBudget = Math.min(...persons.map((p) => Math.floor(p.vacationDays * 0.65)))
    const jointCandidates = candidateWindows(jointCal, jointHolidays)
      .map((w) =>
        evaluateWindow(jointCal, names, w.start, w.end, persons.map((p) => p.id), 'joint'),
      )
      .filter((b): b is VacationBlock => Boolean(b))

    const jointPicked = pickDistributed(jointCandidates, Math.max(jointBudget, 4), 6)
    for (const b of jointPicked) {
      blocks.push(b)
      for (const pid of b.personIds) remainingByPerson[pid] -= b.vacationDaysUsed
    }
  }

  for (const p of persons) {
    const cal = calendars.get(p.id)!
    const names = holidayNameMap(holidaysByPerson[p.id])
    const remaining = remainingByPerson[p.id]
    if (remaining <= 0) continue

    const candidates = candidateWindows(cal, holidaysByPerson[p.id])
      .map((w) => evaluateWindow(cal, names, w.start, w.end, [p.id], 'solo'))
      .filter((b): b is VacationBlock => Boolean(b))
      .filter((b) => !blocks.some((ex) => overlaps(ex, b) && ex.personIds.includes(p.id)))

    const picked = pickDistributed(candidates, remaining, 5)
    for (const b of picked) {
      if (blocks.some((ex) => overlaps(ex, b) && ex.personIds.includes(p.id))) continue
      if (remainingByPerson[p.id] < b.vacationDaysUsed) continue
      blocks.push(b)
      remainingByPerson[p.id] -= b.vacationDaysUsed
    }
  }

  blocks.sort((a, b) => a.start.localeCompare(b.start))
  return { year, blocks, remainingByPerson, holidaysByPerson }
}
