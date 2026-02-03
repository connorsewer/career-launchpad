import type React from 'react'
import { cx, STAGE_COLORS, type Role } from '../types'

type Props = {
  role: Role
  isSelected: boolean
  isDuplicate: boolean
  variant: 'list' | 'kanban'
  onSelect: (id: string) => void
  /** Optional props to spread onto the underlying <button> (used for drag-and-drop). */
  buttonProps?: React.ButtonHTMLAttributes<HTMLButtonElement>
}

function VerificationBadge({ status }: { status?: string }) {
  if (!status) return null
  return (
    <span
      className={cx(
        'px-1.5 py-0.5 rounded uppercase font-semibold',
        status === 'active' && 'bg-green-900/40 text-green-400',
        status === 'unverified' && 'bg-amber-900/40 text-amber-400',
        status === 'stale' && 'bg-red-900/40 text-red-400'
      )}
    >
      {status}
    </span>
  )
}

function OutreachTag({ status }: { status?: string }) {
  if (!status) return null
  return (
    <span
      className={cx(
        'px-1.5 py-0.5 rounded uppercase font-semibold',
        status === 'drafted' && 'bg-sky-900/40 text-sky-400',
        status === 'sent' && 'bg-teal-900/40 text-teal-400',
        status === 'follow-up' && 'bg-orange-900/40 text-orange-400'
      )}
    >
      {status}
    </span>
  )
}

export default function RoleCard({ role, isSelected, isDuplicate, variant, onSelect, buttonProps }: Props) {
  if (variant === 'kanban') {
    return (
      <button
        {...buttonProps}
        className={cx(
          'w-full text-left rounded border p-2 transition-all duration-100',
          isSelected
            ? 'border-console-accent bg-console-accent/10'
            : 'border-console-border bg-console-card hover:bg-console-cardHover',
          buttonProps?.className
        )}
        onClick={(e) => {
          buttonProps?.onClick?.(e)
          if (e.defaultPrevented) return
          onSelect(role.id)
        }}
      >
        <div className="text-xs font-medium leading-tight text-console-text">{role.company}</div>
        <div className="text-[10px] text-console-textMuted leading-tight mt-0.5 line-clamp-1">{role.title}</div>
        {role.track && (
          <div className="text-[9px] text-console-textDim mt-1">{role.track}</div>
        )}
        <div className="mt-1.5 flex items-center gap-1 flex-wrap text-[9px]">
          <VerificationBadge status={role.verificationStatus} />
          <OutreachTag status={role.outreachStatus} />
          {isDuplicate && (
            <span className="px-1.5 py-0.5 rounded bg-orange-900/40 text-orange-400 font-semibold" title="Potential duplicate">⚠</span>
          )}
          {role.score != null && <span className="text-console-textDim font-mono ml-auto">{role.score}</span>}
        </div>
        {role.nextAction && (
          <div className="mt-1.5 text-[9px] text-console-textDim line-clamp-1" title={role.nextAction}>
            → {role.nextAction}
          </div>
        )}
      </button>
    )
  }

  return (
    <button
      className={cx(
        'w-full text-left rounded-md border px-3 py-2 transition-all duration-100',
        isSelected
          ? 'border-console-accent bg-console-accent/10'
          : 'border-console-border bg-console-card hover:bg-console-cardHover hover:border-console-borderLight'
      )}
      onClick={() => onSelect(role.id)}
    >
      <div className="flex items-center justify-between gap-2">
        <div className={cx('text-sm font-medium leading-tight', isSelected ? 'text-console-accent' : 'text-console-text')}>
          {role.company} <span className="text-console-textMuted font-normal">— {role.title}</span>
        </div>
        {role.score != null && (
          <div className="text-[11px] text-console-textDim font-mono shrink-0">{role.score}</div>
        )}
      </div>
      <div className="mt-1 flex flex-wrap gap-1.5 text-[10px] font-medium uppercase tracking-wider">
        <span className={cx('px-2 py-0.5 rounded', STAGE_COLORS[role.stage] || 'bg-console-border text-console-textMuted')}>
          {role.stage}
        </span>
        {role.track && <span className="px-2 py-0.5 rounded bg-console-border text-console-textMuted">{role.track}</span>}
        <VerificationBadge status={role.verificationStatus} />
        <OutreachTag status={role.outreachStatus} />
        {isDuplicate && (
          <span className="px-2 py-0.5 rounded bg-orange-900/40 text-orange-400" title="Potential duplicate">
            ⚠ DUP
          </span>
        )}
      </div>
    </button>
  )
}
