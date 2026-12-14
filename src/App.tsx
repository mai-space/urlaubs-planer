import { DestinationsPanel } from './components/DestinationsPanel'
import { PersonsPanel } from './components/PersonsPanel'
import { PlanPanel } from './components/PlanPanel'
import { useAppStore } from './store'

export default function App() {
  const resetDemo = useAppStore((s) => s.resetDemo)

  return (
    <div className="app">
      <div className="atmosphere" aria-hidden />
      <header className="hero">
        <p className="brand">Brücke</p>
        <h1>Urlaub mit Hebel planen</h1>
        <p className="lede">
          Personen, Feiertage und Brückentage werden zu optimalen Blöcken — gut verteilt über
          das Jahr, abgestimmt in der Gruppe, mit Klima- und Budget-Hinweisen zu Reisezielen.
        </p>
        <div className="hero-cta">
          <a className="btn primary" href="#personen">
            Loslegen
          </a>
          <button type="button" className="btn ghost" onClick={resetDemo}>
            Demo zurücksetzen
          </button>
        </div>
      </header>

      <main className="main">
        <PersonsPanel />
        <PlanPanel />
        <DestinationsPanel />
      </main>

      <footer className="footer">
        <p>
          Lokal / self-hosted · Feiertage offline (DE) · Klima via Open-Meteo · Preise als
          Seed-Durchschnitt
        </p>
      </footer>
    </div>
  )
}
