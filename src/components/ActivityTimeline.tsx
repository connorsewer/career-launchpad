import { useMemo, useState } from 'react'
import type { ActivityEvent, Role } from '../types'
import { cx } from '../types'

type Props = {
  role: Role
  onUpdateRole: (patch: Partial<Role>) => Promise<void>
}

function makeActivityId() {
  // Prefer stable UUIDs when available.
  const id = (globalThis as any)?.crypto?.randomUUID?.()
  return typeof id === 'string' && id ? id : `evt-${Date.now()}`
}

function formatActivityAt(at: string) {
  const dt = new Date(at)
  if (Number.isNaN(dt.getTime())) return at
  return dt.toLocaleString()
}

export function makeStageChangeEvent(prevStage: string, nextStage: string): ActivityEvent {
  return {
    id: makeActivityId(),
    at: new Date().toISOString(),
    kind: 'stage',
    text: `Stage: ${prevStage} → ${nextStage}`,
  }
}

export default function ActivityTimeline({ role, onUpdateRole }: Props) {
  const [newActivityText, setNewActivityText] = useState('')
  const [newActivityKind, setNewActivityKind] = useState<ActivityEvent['kind']>('note')

  const activity = useMemo(() => {
    const items = Array.isArray(role.activity) ? role.activity : []
    return [...items].sort((a, b) => String(b.at).localeCompare(String(a.at)))
  }, [role.activity])

  async function addActivity() {
    const text = newActivityText.trim()
    if (!text) return

    const evt: ActivityEvent = {
      id: makeActivityId(),
      at: new Date().toISOString(),
      kind: newActivityKind ?? 'note',
      text,
    }

    setNewActivityText('')
    setNewActivityKind('note')

    await onUpdateRole({ activity: [evt, ...(role.activity ?? [])] })
  }

  async function deleteActivity(id: string) {
    const next = (role.activity ?? []).filter((e) => e.id !== id)
    await onUpdateRole({ activity: next })
  }

  return (
    <div className="mt-5 pt-4 border-t border-console-border">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[10px] text-console-textDim uppercase tracking-wider">Activity</div>
          <div className="text-[11px] text-console-textMuted">Timestamped notes & events (newest first)</div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 md:grid-cols-6 gap-2">
        <label className="md:col-span-1 text-[11px]">
          <div className="text-console-textMuted mb-1 uppercase tracking-wider text-[10px]">Kind</div>
          <select
            className="border border-console-border rounded px-2 py-1.5 text-xs w-full"
            value={newActivityKind ?? 'note'}
            onChange={(e) => setNewActivityKind((e.target.value || 'note') as ActivityEvent['kind'])}
          >
            <option value="note">note</option>
            <option value="stage">stage</option>
            <option value="system">system</option>
          </select>
        </label>

        <label className="md:col-span-4 text-[11px]">
          <div className="text-console-textMuted mb-1 uppercase tracking-wider text-[10px]">New event</div>
          <input
            className="border border-console-border rounded px-2 py-1.5 text-xs w-full"
            value={newActivityText}
            onChange={(e) => setNewActivityText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                addActivity()
              }
            }}
            placeholder="Add a timestamped note… (Ctrl/Cmd+Enter to save)"
          />
        </label>

        <div className="md:col-span-1 flex items-end">
          <button
            type="button"
            onClick={addActivity}
            className="w-full text-[11px] px-3 py-1.5 rounded bg-console-accent text-console-bg font-semibold hover:bg-console-accent/90 transition-colors"
            title="Add activity (Ctrl/Cmd+Enter)"
          >
            + Add
          </button>
        </div>
      </div>

      <div className="mt-3 rounded border border-console-border bg-console-bg/30">
        {activity.length === 0 ? (
          <div className="px-3 py-3 text-[11px] text-console-textDim">No activity yet.</div>
        ) : (
          <ul className="divide-y divide-console-border">
            {activity.map((evt) => (
              <li key={evt.id} className="px-3 py-2 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] uppercase tracking-wider text-console-textDim">{evt.kind ?? 'note'}</span>
                    <span className="text-[11px] text-console-textMuted" title={evt.at}>
                      {formatActivityAt(evt.at)}
                    </span>
                  </div>
                  <div className={cx('mt-1 text-xs text-console-text whitespace-pre-wrap break-words', evt.kind === 'stage' && 'text-console-textMuted')}>
                    {evt.text}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteActivity(evt.id)}
                  className="shrink-0 text-[11px] px-2 py-1 rounded border border-console-border text-console-textMuted hover:bg-console-cardHover transition-colors"
                  aria-label={`Delete activity event ${evt.id}`}
                  title="Delete event"
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
