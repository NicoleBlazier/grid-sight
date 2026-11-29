import { useState } from 'react'
import { Button, Card } from '../components/ui'
import { WeatherZoneSelect } from '../components/interactive'
import {
  defaultPreferences,
  readPreferences,
  savePreferences,
  type WorkspacePreferences,
} from '../data/workspacePreferences'
import '../styles/settings.css'
export function Settings() {
  const [prefs, setPrefs] = useState(readPreferences)
  const [message, setMessage] = useState('')
  const update = (patch: Partial<WorkspacePreferences>) => {
    setPrefs((p) => ({ ...p, ...patch }))
    setMessage('')
  }
  const save = (p: WorkspacePreferences) => {
    setPrefs(p)
    setMessage(
      savePreferences(p)
        ? 'Workspace preferences saved.'
        : 'Preferences applied for this session; browser storage is unavailable.',
    )
  }
  return (
    <div className="settings-page">
      <Card
        heading="Workspace preferences"
        description="Choose the defaults used when opening dashboard pages. Preferences are stored in this browser; no account is required."
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            save(prefs)
          }}
          className="settings-form"
        >
          <div className="settings-grid">
            <div className="gs-field">
              <label htmlFor="pref-date">Default reporting date</label>
              <select
                id="pref-date"
                value={prefs.date}
                onChange={(e) => update({ date: e.target.value as WorkspacePreferences['date'] })}
              >
                <option value="yesterday">Yesterday (CT)</option>
                <option value="today">Today (CT)</option>
              </select>
            </div>
            <div className="gs-field">
              <label htmlFor="pref-source">Default report source</label>
              <select
                id="pref-source"
                value={prefs.source}
                onChange={(e) =>
                  update({ source: e.target.value as WorkspacePreferences['source'] })
                }
              >
                <option value="ercot">ERCOT</option>
                <option value="eia">EIA (system only)</option>
              </select>
            </div>
            <div className="gs-field">
              <label htmlFor="pref-granularity">Default granularity</label>
              <select
                id="pref-granularity"
                value={prefs.granularity}
                onChange={(e) =>
                  update({ granularity: e.target.value as WorkspacePreferences['granularity'] })
                }
              >
                <option value="hourly">Hourly</option>
                <option value="daily">Daily average</option>
              </select>
            </div>
            <WeatherZoneSelect value={prefs.zones} onChange={(zones) => update({ zones })} />
          </div>
          <p className="gs-muted">
            EIA reports always use system-wide data. Today may have incomplete published readings.
          </p>
          <fieldset className="settings-options">
            <legend>Workspace behavior</legend>
            <label>
              <input
                type="checkbox"
                checked={prefs.autoRefresh}
                onChange={(e) => update({ autoRefresh: e.target.checked })}
              />{' '}
              Automatically refresh current and future ERCOT data
            </label>
            <label>
              <input
                type="checkbox"
                checked={prefs.collapsed}
                onChange={(e) => update({ collapsed: e.target.checked })}
              />{' '}
              Start with collapsed desktop sidebar (on reload)
            </label>
          </fieldset>
          <div className="cluster">
            <Button type="submit">Save preferences</Button>
            <Button type="button" variant="secondary" onClick={() => save(defaultPreferences())}>
              Restore defaults
            </Button>
          </div>
          <p role="status" className="gs-muted">
            {message}
          </p>
        </form>
      </Card>
      <Card heading="About this workspace">
        <p>
          GridSight is a portfolio demonstration using published ERCOT and EIA electricity demand
          data. Not for operational use.
        </p>
        <p className="gs-muted">No authentication or personal account is connected.</p>
      </Card>
    </div>
  )
}
