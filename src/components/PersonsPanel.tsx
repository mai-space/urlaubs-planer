import { BUNDESLAENDER } from '../data/bundeslaender'
import { useAppStore } from '../store'
import type { BundeslandCode } from '../types'

export function PersonsPanel() {
  const persons = useAppStore((s) => s.persons)
  const addPerson = useAppStore((s) => s.addPerson)
  const updatePerson = useAppStore((s) => s.updatePerson)
  const removePerson = useAppStore((s) => s.removePerson)

  return (
    <section className="panel" id="personen">
      <div className="panel-head">
        <div>
          <h2>Personen</h2>
          <p>Urlaubstage, letzter Urlaub und Bundesland — Feiertage hängen am Land.</p>
        </div>
        <button type="button" className="btn ghost" onClick={() => addPerson()}>
          Person hinzufügen
        </button>
      </div>

      <div className="person-grid">
        {persons.map((p) => (
          <article key={p.id} className="person-row">
            <label>
              <span>Name</span>
              <input
                value={p.name}
                onChange={(e) => updatePerson(p.id, { name: e.target.value })}
              />
            </label>
            <label>
              <span>Urlaubstage</span>
              <input
                type="number"
                min={1}
                max={60}
                value={p.vacationDays}
                onChange={(e) =>
                  updatePerson(p.id, { vacationDays: Number(e.target.value) || 0 })
                }
              />
            </label>
            <label>
              <span>Letzter Urlaub</span>
              <input
                type="date"
                value={p.lastVacation}
                onChange={(e) => updatePerson(p.id, { lastVacation: e.target.value })}
              />
            </label>
            <label>
              <span>Bundesland</span>
              <select
                value={p.bundesland}
                onChange={(e) =>
                  updatePerson(p.id, { bundesland: e.target.value as BundeslandCode })
                }
              >
                {BUNDESLAENDER.map((b) => (
                  <option key={b.code} value={b.code}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              className="btn text danger"
              disabled={persons.length <= 1}
              onClick={() => removePerson(p.id)}
            >
              Entfernen
            </button>
          </article>
        ))}
      </div>
    </section>
  )
}
