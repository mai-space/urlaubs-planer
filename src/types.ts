export type BundeslandCode =
  | 'BW'
  | 'BY'
  | 'BE'
  | 'BB'
  | 'HB'
  | 'HH'
  | 'HE'
  | 'MV'
  | 'NI'
  | 'NW'
  | 'RP'
  | 'SL'
  | 'SN'
  | 'ST'
  | 'SH'
  | 'TH'

export type ClimatePref = 'warm' | 'cold' | 'any'

export type Person = {
  id: string
  name: string
  vacationDays: number
  lastVacation: string
  bundesland: BundeslandCode
}

export type Holiday = {
  date: string
  name: string
}

export type VacationBlock = {
  id: string
  start: string
  end: string
  vacationDaysUsed: number
  totalDaysOff: number
  efficiency: number
  bridgeDays: string[]
  holidayNames: string[]
  quarter: 1 | 2 | 3 | 4
  personIds: string[]
  score: number
  kind: 'joint' | 'solo'
}

export type Destination = {
  id: string
  name: string
  country: string
  lat: number
  lon: number
  tags: ClimatePref[]
  blurb: string
}

export type MonthlyPrice = {
  destinationId: string
  /** 1–12 */
  month: number
  avgFlightEur: number
  avgNightEur: number
}

export type WeatherDay = {
  date: string
  maxTemp: number
}

export type DestinationMatch = {
  destination: Destination
  block: VacationBlock
  avgMaxTemp: number
  fit: 'warm' | 'cold' | 'neutral'
  fitScore: number
  estimatedBudgetEur: number
  nights: number
}

export type PlanResult = {
  year: number
  blocks: VacationBlock[]
  remainingByPerson: Record<string, number>
  holidaysByPerson: Record<string, Holiday[]>
}
