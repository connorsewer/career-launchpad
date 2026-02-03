import { cx, type MCState, type Stage } from '../types'

type Props = {
  mcState: MCState
  stages: Stage[]
  tracks: string[]
  scope: 'all' | 'today'
  onStateChange: (next: MCState) => void
}

export default function FilterBar({ mcState, stages, tracks, scope, onStateChange }: Props) {
  return (
    <div>
      <div className="flex items-end gap-2 flex-wrap">
        <label className="text-[11px]">
          <div className="text-console-textMuted mb-1">Stage</div>
          <select
            className="border border-console-border rounded px-2 py-1 text-xs bg-console-bg text-console-text"
            value={mcState.filters.stage}
            onChange={(e) => onStateChange({ ...mcState, filters: { ...mcState.filters, stage: e.target.value } })}
          >
            <option value="">All</option>
            {stages.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>

        <label className="text-[11px]">
          <div className="text-console-textMuted mb-1">Track</div>
          <select
            className="border border-console-border rounded px-2 py-1 text-xs bg-console-bg text-console-text"
            value={mcState.filters.track}
            onChange={(e) => onStateChange({ ...mcState, filters: { ...mcState.filters, track: e.target.value } })}
          >
            <option value="">All</option>
            {tracks.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>

        <label className="text-[11px]">
          <div className="text-console-textMuted mb-1">Verify</div>
          <select
            className="border border-console-border rounded px-2 py-1 text-xs bg-console-bg text-console-text"
            value={mcState.filters.verificationStatus}
            onChange={(e) => onStateChange({ ...mcState, filters: { ...mcState.filters, verificationStatus: e.target.value } })}
          >
            <option value="">All</option>
            <option value="active">active</option>
            <option value="unverified">unverified</option>
            <option value="stale">stale</option>
          </select>
        </label>

        <label className="text-[11px] grow min-w-[160px]">
          <div className="text-console-textMuted mb-1">Search</div>
          <input
            className="border border-console-border rounded px-2 py-1 text-xs w-full bg-console-bg text-console-text placeholder:text-console-textDim"
            placeholder="Company, title, track…"
            value={mcState.query ?? ''}
            onChange={(e) => onStateChange({ ...mcState, query: e.target.value })}
          />
        </label>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="text-[11px] text-console-textMuted">Scope</div>
          <div className="flex items-center gap-0.5 rounded border border-console-border bg-console-bg p-0.5">
            <button
              className={cx(
                'text-[11px] px-2.5 py-1 rounded transition-colors',
                scope === 'all' ? 'bg-console-accent text-console-bg font-semibold' : 'text-console-textMuted hover:text-console-text'
              )}
              onClick={() => onStateChange({ ...mcState, scope: 'all' })}
            >
              All
            </button>
            <button
              className={cx(
                'text-[11px] px-2.5 py-1 rounded transition-colors',
                scope === 'today' ? 'bg-console-accent text-console-bg font-semibold' : 'text-console-textMuted hover:text-console-text'
              )}
              onClick={() => onStateChange({ ...mcState, scope: 'today' })}
              title="Shows roles due today (or earlier)"
            >
              Today
            </button>
          </div>
        </div>

        {scope === 'today' && (
          <div className="text-[11px] text-console-textDim">Due filter + your current Stage/Track/Verify/Search filters</div>
        )}
      </div>
    </div>
  )
}
