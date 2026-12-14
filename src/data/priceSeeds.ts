import type { MonthlyPrice } from '../types'

/**
 * Grobe Durchschnittspreise (EUR) ab DE: Hin-/Rückflug p.P. + Hotel/Nacht.
 * Saisonale Spreizung — keine Live-Preise, Basis für Budgetplanung.
 */
export const PRICE_SEEDS: MonthlyPrice[] = [
  // Teneriffa
  ...seed('tenerife', [420, 400, 380, 390, 410, 480, 520, 510, 430, 400, 410, 450], [95, 90, 85, 90, 100, 120, 140, 135, 110, 95, 100, 115]),
  // Kreta
  ...seed('crete', [0, 0, 280, 300, 340, 420, 480, 470, 360, 300, 0, 0], [0, 0, 70, 80, 95, 120, 150, 145, 100, 75, 0, 0]),
  // Alicante
  ...seed('alicante', [180, 170, 160, 170, 200, 260, 320, 310, 220, 180, 170, 190], [70, 65, 65, 70, 85, 110, 130, 125, 90, 75, 70, 80]),
  // Madeira
  ...seed('madeira', [320, 300, 290, 300, 320, 380, 420, 410, 340, 310, 320, 350], [90, 85, 85, 90, 100, 120, 140, 135, 105, 95, 95, 110]),
  // Sizilien
  ...seed('sicily', [220, 200, 190, 200, 230, 300, 360, 350, 250, 210, 200, 230], [75, 70, 70, 75, 90, 115, 140, 135, 95, 80, 75, 85]),
  // Dubai
  ...seed('dubai', [480, 450, 420, 480, 550, 650, 700, 680, 520, 450, 460, 520], [140, 130, 120, 130, 150, 180, 200, 190, 150, 130, 135, 160]),
  // Lappland
  ...seed('lapland', [380, 360, 340, 320, 300, 350, 380, 370, 320, 300, 340, 400], [110, 105, 95, 85, 80, 90, 100, 95, 85, 90, 105, 130]),
  // Tromsø
  ...seed('tromso', [420, 400, 380, 360, 340, 390, 420, 410, 360, 350, 390, 450], [130, 125, 115, 100, 95, 110, 120, 115, 100, 105, 120, 145]),
  // Zakopane
  ...seed('zakopane', [160, 150, 140, 140, 150, 180, 200, 190, 160, 150, 160, 180], [60, 55, 50, 50, 55, 70, 85, 80, 60, 55, 60, 75]),
  // Innsbruck
  ...seed('innsbruck', [140, 130, 120, 130, 140, 170, 190, 180, 150, 140, 150, 170], [95, 90, 80, 75, 80, 100, 120, 115, 90, 85, 95, 120]),
  // Reykjavík
  ...seed('reykjavik', [280, 260, 250, 260, 300, 380, 450, 440, 320, 280, 270, 300], [140, 130, 120, 125, 140, 170, 200, 195, 150, 135, 130, 150]),
  // Riga
  ...seed('riga', [120, 110, 100, 110, 130, 160, 180, 170, 140, 120, 120, 140], [55, 50, 50, 55, 65, 80, 95, 90, 70, 60, 55, 65]),
]

function seed(
  destinationId: string,
  flights: number[],
  nights: number[],
): MonthlyPrice[] {
  return flights.map((avgFlightEur, i) => ({
    destinationId,
    month: i + 1,
    avgFlightEur,
    avgNightEur: nights[i] ?? 0,
  }))
}

export function getPriceForMonth(destinationId: string, month: number) {
  return PRICE_SEEDS.find((p) => p.destinationId === destinationId && p.month === month)
}
