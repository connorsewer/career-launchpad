export type Stage =
  | 'Lead'
  | 'Sourced'
  | 'Applied'
  | 'Recruiter Screen'
  | 'HM Screen'
  | 'Loop'
  | 'Offer'
  | 'Closed-Win'
  | 'Closed-Lost'

export type ActivityEvent = {
  /** Stable unique id for deletion + sync */
  id: string
  /** ISO timestamp (UTC), e.g. 2026-01-31T18:12:03.123Z */
  at: string
  /** Freeform event type (kept flexible for future automation) */
  kind?: 'note' | 'stage' | 'system'
  /** Markdown-ish/plaintext note */
  text: string
}

export type Role = {
  id: string
  company: string
  title: string
  stage: Stage
  track?: string
  location?: string
  link?: string
  source?: string
  score?: number | null
  priority?: number | null
  nextAction?: string
  nextActionDate?: string
  verificationStatus?: 'active' | 'unverified' | 'stale'
  verifiedActiveAt?: string
  notes?: string
  /** Timestamped per-role activity/timeline events (newest-first in UI) */
  activity?: ActivityEvent[]
  stakeholders?: unknown[]
  materialsUsed?: Record<string, unknown>
  statusHistory?: unknown[]
  outreachStatus?: 'drafted' | 'sent' | 'follow-up'
  tags?: string[]
  canonicalLink?: string
  lastTouched?: string
}

export type Pipeline = {
  schemaVersion: number
  stages: Stage[]
  roles: Role[]
}

export type MCState = {
  schemaVersion: number
  lastOpenedRoleId: string | null
  view?: 'list' | 'kanban'
  scope?: 'all' | 'today'
  theme?: 'dark' | 'light'
  query?: string
  filters: {
    stage: string
    track: string
    verificationStatus: string
  }
}

export const STAGE_COLORS: Record<string, string> = {
  Lead: 'bg-console-textDim/20 text-console-textMuted',
  Sourced: 'bg-blue-900/30 text-blue-400',
  Applied: 'bg-indigo-900/30 text-indigo-400',
  'Recruiter Screen': 'bg-purple-900/30 text-purple-400',
  'HM Screen': 'bg-violet-900/30 text-violet-400',
  Loop: 'bg-amber-900/30 text-amber-400',
  Offer: 'bg-emerald-900/30 text-emerald-400',
  'Closed-Win': 'bg-green-900/40 text-green-400',
  'Closed-Lost': 'bg-red-900/30 text-red-400',
}

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(' ')
}

export function normalizeState(raw: any): MCState {
  return {
    schemaVersion: Number(raw?.schemaVersion ?? 1),
    lastOpenedRoleId: (raw?.lastOpenedRoleId as string | null) ?? null,
    view: (raw?.view as any) === 'kanban' ? 'kanban' : 'list',
    scope: (raw?.scope as any) === 'today' ? 'today' : 'all',
    theme: (raw?.theme as any) === 'light' ? 'light' : 'dark',
    query: String(raw?.query ?? ''),
    filters: {
      stage: String(raw?.filters?.stage ?? ''),
      track: String(raw?.filters?.track ?? ''),
      verificationStatus: String(raw?.filters?.verificationStatus ?? ''),
    },
  }
}
