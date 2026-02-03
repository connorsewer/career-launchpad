import { useState } from 'react'
import { cx, STAGE_COLORS, type Role, type Stage, type Pipeline } from '../types'
import ActivityTimeline, { makeStageChangeEvent } from './ActivityTimeline'

type Props = {
  role: Role | null
  pipeline: Pipeline
  isDuplicate: boolean
  onUpdateRole: (patch: Partial<Role>) => Promise<void>
  onDeleteRole: () => Promise<void>
}

export default function RoleDetailDrawer({ role, pipeline, isDuplicate, onUpdateRole, onDeleteRole }: Props) {
  const [deleteConfirm, setDeleteConfirm] = useState(false)

  const roleId = role?.id
  const [prevRoleId, setPrevRoleId] = useState(roleId)
  if (roleId !== prevRoleId) {
    setPrevRoleId(roleId)
    if (deleteConfirm) setDeleteConfirm(false)
  }

  if (!role) {
    return (
      <div className="rounded-lg border border-console-border bg-console-card p-6 text-sm text-console-textMuted text-center">
        Select a role to view details
        <div className="text-[11px] mt-2 text-console-textDim">↑↓ to navigate · Esc to deselect</div>
      </div>
    )
  }

  const r = role

  function rolePill(r: Role) {
    return (
      <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] font-medium uppercase tracking-wider">
        <span className={cx('px-2 py-0.5 rounded', STAGE_COLORS[r.stage] || 'bg-console-border text-console-textMuted')}>
          {r.stage}
        </span>
        {r.track && <span className="px-2 py-0.5 rounded bg-console-border text-console-textMuted">{r.track}</span>}
        {r.verificationStatus && (
          <span
            className={cx(
              'px-2 py-0.5 rounded',
              r.verificationStatus === 'active' && 'bg-green-900/40 text-green-400',
              r.verificationStatus === 'unverified' && 'bg-amber-900/40 text-amber-400',
              r.verificationStatus === 'stale' && 'bg-red-900/40 text-red-400'
            )}
          >
            {r.verificationStatus}
          </span>
        )}
        {r.outreachStatus && (
          <span
            className={cx(
              'px-2 py-0.5 rounded',
              r.outreachStatus === 'drafted' && 'bg-sky-900/40 text-sky-400',
              r.outreachStatus === 'sent' && 'bg-teal-900/40 text-teal-400',
              r.outreachStatus === 'follow-up' && 'bg-orange-900/40 text-orange-400'
            )}
          >
            {r.outreachStatus}
          </span>
        )}
      </div>
    )
  }

  return (
    <div key={role.id} className="rounded-lg border border-console-border bg-console-card p-5 animate-slide-in">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">
            <span className="text-console-accent">{role.company}</span>
            <span className="text-console-textMuted font-normal"> — {role.title}</span>
          </h2>
          <div className="mt-1 text-xs text-console-textMuted">{role.location ?? ''}</div>
          {role.link && (
            <a
              className="mt-1.5 inline-block text-xs text-console-accent hover:underline"
              href={role.link}
              target="_blank"
              rel="noreferrer"
            >
              Open posting →
            </a>
          )}
          {role.canonicalLink && (
            <a
              className="mt-1 inline-block text-xs text-console-accent hover:underline ml-3"
              href={role.canonicalLink}
              target="_blank"
              rel="noreferrer"
            >
              Canonical link →
            </a>
          )}
        </div>
        <div className="text-right shrink-0">
          <div className="text-[10px] text-console-textDim uppercase tracking-wider">ID</div>
          <div className="text-[11px] font-mono text-console-textMuted">{role.id}</div>
        </div>
      </div>

      {role.verificationStatus && role.verificationStatus !== 'active' && (
        <div className="mt-3 px-3 py-2 rounded border border-amber-800/50 bg-amber-900/20 text-[11px] text-amber-400">
          ⚠ Unverified posting — do not outreach/apply yet
        </div>
      )}

      {isDuplicate && (
        <div className="mt-3 px-3 py-2 rounded border border-orange-800/50 bg-orange-900/20 text-[11px] text-orange-400">
          ⚠ Potential duplicate — &quot;{role.company}&quot; appears multiple times in the pipeline
        </div>
      )}

      <div className="mt-3">{rolePill(role)}</div>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3">
        <label className="text-[11px]">
          <div className="text-console-textMuted mb-1 uppercase tracking-wider text-[10px]">Stage</div>
          <select
            className="border border-console-border rounded px-2 py-1.5 text-xs w-full"
            value={role.stage}
            onChange={(e) => {
              const nextStage = e.target.value as Stage
              const prevStage = r.stage
              if (nextStage === prevStage) return
              const evt = makeStageChangeEvent(prevStage, nextStage)
              onUpdateRole({ stage: nextStage, activity: [evt, ...(r.activity ?? [])] })
            }}
          >
            {pipeline.stages.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <label className="text-[11px]">
          <div className="text-console-textMuted mb-1 uppercase tracking-wider text-[10px]">Verification</div>
          <select
            className="border border-console-border rounded px-2 py-1.5 text-xs w-full"
            value={role.verificationStatus ?? ''}
            onChange={(e) =>
              onUpdateRole({
                verificationStatus: (e.target.value || undefined) as Role['verificationStatus'],
                verifiedActiveAt: e.target.value === 'active' ? new Date().toISOString().slice(0, 10) : role.verifiedActiveAt,
              })
            }
          >
            <option value="">(none)</option>
            <option value="active">active</option>
            <option value="unverified">unverified</option>
            <option value="stale">stale</option>
          </select>
        </label>

        <label className="text-[11px]">
          <div className="text-console-textMuted mb-1 uppercase tracking-wider text-[10px]">Track</div>
          <input
            className="border border-console-border rounded px-2 py-1.5 text-xs w-full"
            value={role.track ?? ''}
            onChange={(e) => onUpdateRole({ track: e.target.value || undefined })}
            placeholder="e.g., SVP GTM Ops"
          />
        </label>

        <label className="text-[11px]">
          <div className="text-console-textMuted mb-1 uppercase tracking-wider text-[10px]">Location</div>
          <input
            className="border border-console-border rounded px-2 py-1.5 text-xs w-full"
            value={role.location ?? ''}
            onChange={(e) => onUpdateRole({ location: e.target.value || undefined })}
            placeholder="e.g., Remote (US)"
          />
        </label>

        <label className="text-[11px] md:col-span-2">
          <div className="text-console-textMuted mb-1 uppercase tracking-wider text-[10px]">Link</div>
          <input
            className="border border-console-border rounded px-2 py-1.5 text-xs w-full"
            value={role.link ?? ''}
            onChange={(e) => onUpdateRole({ link: e.target.value || undefined })}
            placeholder="ATS / posting URL"
          />
        </label>

        <label className="text-[11px] md:col-span-2">
          <div className="text-console-textMuted mb-1 uppercase tracking-wider text-[10px]">Canonical Link</div>
          <input
            className="border border-console-border rounded px-2 py-1.5 text-xs w-full"
            value={role.canonicalLink ?? ''}
            onChange={(e) => onUpdateRole({ canonicalLink: e.target.value || undefined })}
            placeholder="Verified company careers URL"
          />
        </label>

        <label className="text-[11px]">
          <div className="text-console-textMuted mb-1 uppercase tracking-wider text-[10px]">Outreach Status</div>
          <select
            className="border border-console-border rounded px-2 py-1.5 text-xs w-full"
            value={role.outreachStatus ?? ''}
            onChange={(e) => onUpdateRole({ outreachStatus: (e.target.value || undefined) as Role['outreachStatus'] })}
          >
            <option value="">(none)</option>
            <option value="drafted">drafted</option>
            <option value="sent">sent</option>
            <option value="follow-up">follow-up</option>
          </select>
        </label>

        <label className="text-[11px]">
          <div className="text-console-textMuted mb-1 uppercase tracking-wider text-[10px]">Score</div>
          <input
            type="number"
            className="border border-console-border rounded px-2 py-1.5 text-xs w-full"
            value={role.score ?? ''}
            onChange={(e) => onUpdateRole({ score: e.target.value ? Number(e.target.value) : null })}
          />
        </label>

        <label className="text-[11px] md:col-span-2">
          <div className="text-console-textMuted mb-1 uppercase tracking-wider text-[10px]">Next Action</div>
          <input
            className="border border-console-border rounded px-2 py-1.5 text-xs w-full"
            value={role.nextAction ?? ''}
            onChange={(e) => onUpdateRole({ nextAction: e.target.value })}
            placeholder="e.g., Verify ATS link; map CRO + Head of Talent"
          />
        </label>

        <label className="text-[11px]">
          <div className="text-console-textMuted mb-1 uppercase tracking-wider text-[10px]">Next Action Date</div>
          <input
            type="date"
            className="border border-console-border rounded px-2 py-1.5 text-xs w-full"
            value={role.nextActionDate ?? ''}
            onChange={(e) => onUpdateRole({ nextActionDate: e.target.value })}
          />
        </label>

        <label className="text-[11px]">
          <div className="text-console-textMuted mb-1 uppercase tracking-wider text-[10px]">Last Touched</div>
          <input
            type="date"
            className="border border-console-border rounded px-2 py-1.5 text-xs w-full"
            value={role.lastTouched ?? ''}
            onChange={(e) => onUpdateRole({ lastTouched: e.target.value || undefined })}
          />
        </label>

        <label className="text-[11px] md:col-span-2">
          <div className="text-console-textMuted mb-1 uppercase tracking-wider text-[10px]">Notes</div>
          <textarea
            className="border border-console-border rounded px-2 py-1.5 text-xs w-full min-h-[140px] resize-y"
            value={role.notes ?? ''}
            onChange={(e) => onUpdateRole({ notes: e.target.value })}
          />
        </label>
      </div>

      <ActivityTimeline role={role} onUpdateRole={onUpdateRole} />

      <div className="mt-5 pt-4 border-t border-console-border flex items-center justify-between">
        <div className="text-[10px] text-console-textDim">↑↓ navigate · Esc deselect</div>
        {!deleteConfirm ? (
          <button
            onClick={() => setDeleteConfirm(true)}
            className="text-[11px] px-3 py-1.5 rounded border border-red-900/50 text-red-400 hover:bg-red-900/20 transition-colors"
          >
            Delete Role
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-[11px] text-red-400">Confirm delete?</span>
            <button
              onClick={onDeleteRole}
              className="text-[11px] px-3 py-1.5 rounded bg-red-900/40 text-red-400 hover:bg-red-900/60 font-semibold transition-colors"
            >
              Yes, delete
            </button>
            <button
              onClick={() => setDeleteConfirm(false)}
              className="text-[11px] px-3 py-1.5 rounded border border-console-border text-console-textMuted hover:bg-console-cardHover transition-colors"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
