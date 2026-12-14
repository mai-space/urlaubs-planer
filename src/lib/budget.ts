import { getPriceForMonth } from '../data/priceSeeds'

/** Personen teilen sich Zimmer zu zweit (aufgerundet). */
export function estimateBudget(
  destinationId: string,
  month: number,
  personsCount: number,
  nights: number,
): number {
  const price = getPriceForMonth(destinationId, month)
  if (!price || price.avgFlightEur <= 0 || price.avgNightEur <= 0) return 0

  const rooms = Math.max(1, Math.ceil(personsCount / 2))
  const flights = price.avgFlightEur * personsCount
  const stay = price.avgNightEur * nights * rooms
  return Math.round(flights + stay)
}

export function formatEur(value: number): string {
  if (!value) return '—'
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0,
  }).format(value)
}
