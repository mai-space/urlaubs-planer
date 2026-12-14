import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DESTINATIONS } from './data/destinations'
import { planVacations } from './lib/optimizer'
import { suggestPlanningYear } from './lib/planningYear'
import { matchDestinationsToBlocks } from './lib/weather'
import type {
  ClimatePref,
  Destination,
  DestinationMatch,
  Person,
  PlanResult,
} from './types'

function uid(): string {
  return crypto.randomUUID()
}

type AppState = {
  persons: Person[]
  planningYear: number
  climatePref: ClimatePref
  selectedDestinationIds: string[]
  plan: PlanResult | null
  matches: DestinationMatch[]
  weatherStatus: 'idle' | 'loading' | 'ready' | 'error'
  weatherError: string | null
  addPerson: ( partial?: Partial<Omit<Person, 'id'>>) => void
  updatePerson: (id: string, patch: Partial<Person>) => void
  removePerson: (id: string) => void
  setPlanningYear: (year: number) => void
  syncSuggestedYear: () => void
  setClimatePref: (pref: ClimatePref) => void
  toggleDestination: (id: string) => void
  selectAllDestinations: () => void
  runPlan: () => void
  runWeatherMatch: () => Promise<void>
  resetDemo: () => void
}

const demoPersons = (): Person[] => {
  const y = new Date().getFullYear()
  return [
    {
      id: uid(),
      name: 'Alex',
      vacationDays: 30,
      lastVacation: `${y}-08-15`,
      bundesland: 'BY',
    },
    {
      id: uid(),
      name: 'Sam',
      vacationDays: 28,
      lastVacation: `${y}-09-01`,
      bundesland: 'BY',
    },
  ]
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      persons: demoPersons(),
      planningYear: suggestPlanningYear(demoPersons()),
      climatePref: 'warm',
      selectedDestinationIds: DESTINATIONS.slice(0, 6).map((d) => d.id),
      plan: null,
      matches: [],
      weatherStatus: 'idle',
      weatherError: null,

      addPerson: (partial) =>
        set((s) => ({
          persons: [
            ...s.persons,
            {
              id: uid(),
              name: partial?.name ?? `Person ${s.persons.length + 1}`,
              vacationDays: partial?.vacationDays ?? 30,
              lastVacation: partial?.lastVacation ?? `${new Date().getFullYear()}-07-01`,
              bundesland: partial?.bundesland ?? 'BY',
            },
          ],
        })),

      updatePerson: (id, patch) =>
        set((s) => ({
          persons: s.persons.map((p) => (p.id === id ? { ...p, ...patch } : p)),
        })),

      removePerson: (id) =>
        set((s) => ({
          persons: s.persons.filter((p) => p.id !== id),
        })),

      setPlanningYear: (year) => set({ planningYear: year, plan: null, matches: [] }),

      syncSuggestedYear: () => {
        const year = suggestPlanningYear(get().persons)
        set({ planningYear: year })
      },

      setClimatePref: (pref) => set({ climatePref: pref }),

      toggleDestination: (id) =>
        set((s) => ({
          selectedDestinationIds: s.selectedDestinationIds.includes(id)
            ? s.selectedDestinationIds.filter((x) => x !== id)
            : [...s.selectedDestinationIds, id],
        })),

      selectAllDestinations: () =>
        set({ selectedDestinationIds: DESTINATIONS.map((d) => d.id) }),

      runPlan: () => {
        const { persons, planningYear } = get()
        const plan = planVacations(persons, planningYear)
        set({ plan, matches: [], weatherStatus: 'idle', weatherError: null })
      },

      runWeatherMatch: async () => {
        const { plan, selectedDestinationIds, climatePref, persons, planningYear } = get()
        if (!plan || plan.blocks.length === 0) return
        set({ weatherStatus: 'loading', weatherError: null })
        try {
          const destinations: Destination[] = DESTINATIONS.filter((d) =>
            selectedDestinationIds.includes(d.id),
          )
          const matches = await matchDestinationsToBlocks({
            destinations,
            blocks: plan.blocks.filter((b) => b.kind === 'joint' || persons.length === 1),
            pref: climatePref,
            personsCount: persons.length,
            year: planningYear,
          })
          set({ matches, weatherStatus: 'ready' })
        } catch (e) {
          set({
            weatherStatus: 'error',
            weatherError: e instanceof Error ? e.message : 'Unbekannter Fehler',
          })
        }
      },

      resetDemo: () => {
        const persons = demoPersons()
        set({
          persons,
          planningYear: suggestPlanningYear(persons),
          plan: null,
          matches: [],
          weatherStatus: 'idle',
          weatherError: null,
          climatePref: 'warm',
          selectedDestinationIds: DESTINATIONS.slice(0, 6).map((d) => d.id),
        })
      },
    }),
    {
      name: 'bruecke-urlaubsplaner',
      partialize: (s) => ({
        persons: s.persons,
        planningYear: s.planningYear,
        climatePref: s.climatePref,
        selectedDestinationIds: s.selectedDestinationIds,
      }),
    },
  ),
)
