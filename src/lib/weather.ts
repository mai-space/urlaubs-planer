import type { ClimatePref, Destination, DestinationMatch, VacationBlock, WeatherDay } from '../types'
import { daysBetweenInclusive, iso, monthOf } from './dates'
import { estimateBudget } from './budget'

const climateCache = new Map<string, WeatherDay[]>()

/**
 * Klimanormalen über die letzten ~10 Jahre (Archive API), gemittelt je Kalendertag.
 * Kein Kurzfrist-Forecast — geeignet für Reiseplanung Monate im Voraus.
 */
export async function fetchClimateNormals(
  destination: Destination,
  year: number,
): Promise<WeatherDay[]> {
  const cacheKey = `${destination.id}-${year}`
  const hit = climateCache.get(cacheKey)
  if (hit) return hit

  const endYear = Math.min(new Date().getFullYear() - 1, 2024)
  const startYear = endYear - 9
  const url =
    `https://archive-api.open-meteo.com/v1/archive` +
    `?latitude=${destination.lat}&longitude=${destination.lon}` +
    `&start_date=${startYear}-01-01&end_date=${endYear}-12-31` +
    `&daily=temperature_2m_max&timezone=auto`

  const res = await fetch(url)
  if (!res.ok) {
    throw new Error(`Wetterdaten für ${destination.name} nicht ladbar (${res.status})`)
  }
  const data = (await res.json()) as {
    daily: { time: string[]; temperature_2m_max: (number | null)[] }
  }

  const buckets = new Map<string, number[]>()
  data.daily.time.forEach((t, i) => {
    const temp = data.daily.temperature_2m_max[i]
    if (temp == null || Number.isNaN(temp)) return
    const md = t.slice(5) // MM-DD
    const arr = buckets.get(md) ?? []
    arr.push(temp)
    buckets.set(md, arr)
  })

  const days: WeatherDay[] = []
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  const end = isLeap ? `${year}-12-31` : `${year}-12-31`
  for (const d of daysBetweenInclusive(`${year}-01-01`, end)) {
    const key = iso(d)
    const md = key.slice(5)
    const samples = buckets.get(md) ?? buckets.get(md === '02-29' ? '02-28' : md) ?? []
    const avg =
      samples.length > 0 ? samples.reduce((a, b) => a + b, 0) / samples.length : Number.NaN
    days.push({ date: key, maxTemp: Math.round(avg * 10) / 10 })
  }

  climateCache.set(cacheKey, days)
  return days
}

function classifyTemp(avgMax: number): 'warm' | 'cold' | 'neutral' {
  if (avgMax >= 25 && avgMax <= 30) return 'warm'
  if (avgMax <= 4) return 'cold'
  return 'neutral'
}

function fitScore(avgMax: number, pref: ClimatePref, tags: ClimatePref[]): number {
  const kind = classifyTemp(avgMax)
  if (pref === 'warm') {
    if (kind === 'warm') return 100 - Math.abs(27.5 - avgMax) * 4
    if (avgMax > 22 && avgMax < 32) return 55 - Math.abs(27.5 - avgMax) * 3
    return 0
  }
  if (pref === 'cold') {
    if (kind === 'cold') return 100 - Math.max(0, avgMax) * 5
    if (avgMax <= 8) return 50 - avgMax * 4
    return 0
  }
  // any: prefer destinations whose tags match the actual climate window
  if (kind === 'warm' && tags.includes('warm')) return 80
  if (kind === 'cold' && tags.includes('cold')) return 80
  return 20
}

export async function matchDestinationsToBlocks(options: {
  destinations: Destination[]
  blocks: VacationBlock[]
  pref: ClimatePref
  personsCount: number
  year: number
}): Promise<DestinationMatch[]> {
  const { destinations, blocks, pref, personsCount, year } = options
  if (blocks.length === 0 || destinations.length === 0) return []

  const filtered =
    pref === 'any' ? destinations : destinations.filter((d) => d.tags.includes(pref))

  const normals = await Promise.all(
    filtered.map(async (d) => ({ destination: d, days: await fetchClimateNormals(d, year) })),
  )

  const matches: DestinationMatch[] = []

  for (const block of blocks) {
    const blockDates = new Set(daysBetweenInclusive(block.start, block.end).map(iso))
    for (const { destination, days } of normals) {
      const temps = days.filter((d) => blockDates.has(d.date)).map((d) => d.maxTemp).filter((t) => !Number.isNaN(t))
      if (temps.length === 0) continue
      const avgMaxTemp = Math.round((temps.reduce((a, b) => a + b, 0) / temps.length) * 10) / 10
      const fit = classifyTemp(avgMaxTemp)
      const score = fitScore(avgMaxTemp, pref, destination.tags)
      if (score < 40) continue

      const nights = Math.max(1, block.totalDaysOff - 1)
      const month = monthOf(block.start)
      const estimatedBudgetEur = estimateBudget(destination.id, month, personsCount, nights)

      matches.push({
        destination,
        block,
        avgMaxTemp,
        fit,
        fitScore: Math.round(score),
        estimatedBudgetEur,
        nights,
      })
    }
  }

  return matches.sort((a, b) => b.fitScore - a.fitScore || a.estimatedBudgetEur - b.estimatedBudgetEur)
}
