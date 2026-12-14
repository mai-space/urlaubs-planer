import { DESTINATIONS } from '../data/destinations'
import { formatEur } from '../lib/budget'
import { useAppStore } from '../store'
import type { ClimatePref } from '../types'
import { format, parseISO } from 'date-fns'
import { de } from 'date-fns/locale'

export function DestinationsPanel() {
  const climatePref = useAppStore((s) => s.climatePref)
  const setClimatePref = useAppStore((s) => s.setClimatePref)
  const selectedDestinationIds = useAppStore((s) => s.selectedDestinationIds)
  const toggleDestination = useAppStore((s) => s.toggleDestination)
  const selectAllDestinations = useAppStore((s) => s.selectAllDestinations)
  const plan = useAppStore((s) => s.plan)
  const runWeatherMatch = useAppStore((s) => s.runWeatherMatch)
  const matches = useAppStore((s) => s.matches)
  const weatherStatus = useAppStore((s) => s.weatherStatus)
  const weatherError = useAppStore((s) => s.weatherError)

  return (
    <section className="panel" id="ziele">
      <div className="panel-head">
        <div>
          <h2>Reiseziele & Klima</h2>
          <p>
            Klimanormalen (Open-Meteo) zeigen, ob ein Block eher angenehm warm (25–30 °C) oder
            knackig kalt (max. 4 °C) ist. Budgets basieren auf Durchschnittspreisen.
          </p>
        </div>
        <div className="plan-controls">
          <div className="pref-toggle" role="group" aria-label="Klimapräferenz">
            {(
              [
                ['warm', 'Warm'],
                ['cold', 'Kalt'],
                ['any', 'Beides'],
              ] as [ClimatePref, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`btn chip ${climatePref === value ? 'active' : ''}`}
                onClick={() => setClimatePref(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn primary"
            disabled={!plan || plan.blocks.length === 0 || weatherStatus === 'loading'}
            onClick={() => void runWeatherMatch()}
          >
            {weatherStatus === 'loading' ? 'Lade Klima…' : 'Ziele matchen'}
          </button>
        </div>
      </div>

      <div className="dest-actions">
        <button type="button" className="btn text" onClick={selectAllDestinations}>
          Alle Ziele
        </button>
      </div>

      <div className="dest-grid">
        {DESTINATIONS.map((d) => {
          const on = selectedDestinationIds.includes(d.id)
          return (
            <button
              key={d.id}
              type="button"
              className={`dest-tile ${on ? 'on' : ''}`}
              onClick={() => toggleDestination(d.id)}
              aria-pressed={on}
            >
              <strong>{d.name}</strong>
              <span>{d.country}</span>
              <em>{d.tags.includes('warm') ? 'warm' : 'kalt'}</em>
            </button>
          )
        })}
      </div>

      {weatherError && <p className="error-line">{weatherError}</p>}

      {matches.length > 0 && (
        <div className="match-table-wrap">
          <table className="match-table">
            <thead>
              <tr>
                <th>Ziel</th>
                <th>Zeitraum</th>
                <th>Ø Max.</th>
                <th>Fit</th>
                <th>Budget*</th>
              </tr>
            </thead>
            <tbody>
              {matches.slice(0, 12).map((m) => (
                <tr key={`${m.destination.id}-${m.block.id}`}>
                  <td>
                    <strong>{m.destination.name}</strong>
                    <div className="muted">{m.destination.country}</div>
                  </td>
                  <td>
                    {format(parseISO(m.block.start), 'd. MMM', { locale: de })} –{' '}
                    {format(parseISO(m.block.end), 'd. MMM', { locale: de })}
                  </td>
                  <td>{m.avgMaxTemp.toFixed(1)} °C</td>
                  <td>
                    <span className={`fit ${m.fit}`}>
                      {m.fit === 'warm' ? 'warm' : m.fit === 'cold' ? 'kalt' : 'neutral'} ·{' '}
                      {m.fitScore}
                    </span>
                  </td>
                  <td>{formatEur(m.estimatedBudgetEur)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="fineprint">
            *Budget = Ø-Flug p.P. + Hotel/Nacht (2 Personen/Zimmer), Seed-Daten — keine Live-Preise.
          </p>
        </div>
      )}
    </section>
  )
}
