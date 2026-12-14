import { differenceInCalendarDays, getYear, parseISO } from 'date-fns'
import type { Person } from '../types'

/**
 * Laufendes Jahr, wenn der letzte Urlaub im Vorjahr (oder früher) lag.
 * Sonst kommendes Jahr — typisch nach bereits genommenem Urlaub im laufenden Jahr.
 * Ab ~45 Resttagen im Kalenderjahr weichen wir aufs nächste Jahr aus.
 */
export function suggestPlanningYear(persons: Person[], today = new Date()): number {
  const nowYear = getYear(today)
  if (persons.length === 0) return nowYear

  const years = persons.map((p) => getYear(parseISO(p.lastVacation)))
  const latest = Math.max(...years)
  const daysLeft = differenceInCalendarDays(new Date(nowYear, 11, 31), today)

  if (latest < nowYear) {
    return daysLeft < 45 ? nowYear + 1 : nowYear
  }
  if (latest === nowYear) return nowYear + 1
  return latest + 1
}

export function planningYearHint(persons: Person[], year: number): string {
  if (persons.length === 0) {
    return 'Personen anlegen, dann wird das Planungsjahr aus dem letzten Urlaub abgeleitet.'
  }
  const anyThisYear = persons.some((p) => getYear(parseISO(p.lastVacation)) === year)
  if (anyThisYear) {
    return 'Mindestens eine Person hatte bereits Urlaub in diesem Jahr — alternativ nächstes Jahr wählen.'
  }
  return `Vorschlag basiert auf dem letzten Urlaub der Gruppe → ${year}.`
}
