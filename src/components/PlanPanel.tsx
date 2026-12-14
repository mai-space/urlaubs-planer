import { format, parseISO } from 'date-fns'
import { de } from 'date-fns/locale'
import { useAppStore } from '../store'
import { planningYearHint } from '../lib/planningYear'

function fmt(iso: string) {
  return format(parseISO(iso), 'd. MMM', { locale: de })
}

export function PlanPanel() {
  const persons = useAppStore((s) => s.persons)
  const planningYear = useAppStore((s) => s.planningYear)
  const setPlanningYear = useAppStore((s) => s.setPlanningYear)
  const syncSuggestedYear = useAppStore((s) => s.syncSuggestedYear)
  const runPlan = useAppStore((s) => s.runPlan)
  const plan = useAppStore((s) => s.plan)

  return (
    <section className="panel" id="plan">
      <div className="panel-head">
        <div>
          <h2>Urlaubsplan</h2>
          <p>{planningYearHint(persons, planningYear)}</p>
        </div>
        <div className="plan-controls">
          <label className="year-field">
            <span>Jahr</span>
            <input
              type="number"
              value={planningYear}
              min={2024}
              max={2035}
              onChange={(e) => setPlanningYear(Number(e.target.value) || planningYear)}
            />
          </label>
          <button type="button" className="btn ghost" onClick={syncSuggestedYear}>
            Jahr vorschlagen
          </button>
          <button type="button" className="btn primary" onClick={runPlan}>
            Plan berechnen
          </button>
        </div>
      </div>

      {!plan && (
        <p className="empty-hint">
          Noch kein Plan. Personen prüfen und „Plan berechnen“ wählen — Brückentage und
          Jahresverteilung kommen dann hierher.
        </p>
      )}

      {plan && (
        <div className="plan-layout">
          <div className="remain-strip">
            {persons.map((p) => (
              <div key={p.id} className="remain-item">
                <strong>{p.name}</strong>
                <span>
                  {plan.remainingByPerson[p.id] ?? 0} von {p.vacationDays} Tagen übrig
                </span>
              </div>
            ))}
          </div>

          <ol className="block-list">
            {plan.blocks.map((b) => {
              const names = persons
                .filter((p) => b.personIds.includes(p.id))
                .map((p) => p.name)
                .join(', ')
              return (
                <li key={b.id} className={`block-item ${b.kind}`}>
                  <div className="block-top">
                    <time>
                      {fmt(b.start)} – {fmt(b.end)}
                    </time>
                    <span className="tag">{b.kind === 'joint' ? 'Gemeinsam' : 'Solo'}</span>
                  </div>
                  <p className="block-meta">
                    {b.totalDaysOff} freie Tage · {b.vacationDaysUsed} Urlaubstage · Hebel{' '}
                    {b.efficiency}× · {names}
                  </p>
                  {b.holidayNames.length > 0 && (
                    <p className="block-holidays">Feiertage: {b.holidayNames.join(', ')}</p>
                  )}
                  {b.bridgeDays.length > 0 && (
                    <p className="block-bridges">
                      Brückentage: {b.bridgeDays.map((d) => fmt(d)).join(', ')}
                    </p>
                  )}
                </li>
              )
            })}
          </ol>

          {plan.blocks.length === 0 && (
            <p className="empty-hint">Keine sinnvollen Blöcke gefunden — Jahr oder Tage prüfen.</p>
          )}
        </div>
      )}
    </section>
  )
}
