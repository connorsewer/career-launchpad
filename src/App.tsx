import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getPipeline, savePipeline, getState, saveState } from './lib/api'
import { cx, normalizeState, type Role, type Stage, type Pipeline, type MCState } from './types'
import FilterBar from './components/FilterBar'
import KanbanBoard from './components/KanbanBoard'
import RoleCard from './components/RoleCard'
import RoleDetailDrawer from './components/RoleDetailDrawer'

export default function App() {
  const [pipeline, setPipeline] = useState<Pipeline | null>(null)
  const [mcState, setMcState] = useState<MCState | null>(null)
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null)
  const [status, setStatus] = useState<string>('')
  const [error, setError] = useState<string>('')
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    ;(async () => {
      try {
        const [p, s] = await Promise.all([getPipeline(), getState()])
        const normalized = normalizeState(s)
        setPipeline(p)
        setMcState(normalized)
        const initial = normalized.lastOpenedRoleId ?? (p?.roles?.[0]?.id ?? null)
        setSelectedRoleId(initial)
      } catch (e: any) {
        setError(String(e?.message ?? e))
      }
    })()
  }, [])

  useEffect(() => {
    const theme = mcState?.theme ?? 'dark'
    document.documentElement.dataset.theme = theme
  }, [mcState?.theme])

  const roles = pipeline?.roles ?? []
  const selectedRole = roles.find((r) => r.id === selectedRoleId) ?? null

  const query = (mcState?.query ?? '').trim().toLowerCase()

  const duplicateCompanies = useMemo(() => {
    const counts: Record<string, number> = {}
    for (const r of roles) {
      const key = r.company.toLowerCase().trim()
      counts[key] = (counts[key] || 0) + 1
    }
    const dupes = new Set<string>()
    for (const [k, v] of Object.entries(counts)) {
      if (v > 1) dupes.add(k)
    }
    return dupes
  }, [roles])

  const baseFilteredRoles = useMemo(() => {
    if (!pipeline || !mcState) return [] as Role[]
    const { stage, track, verificationStatus } = mcState.filters
    return pipeline.roles
      .filter((r) => (stage ? r.stage === stage : true))
      .filter((r) => (track ? (r.track ?? '') === track : true))
      .filter((r) => (verificationStatus ? (r.verificationStatus ?? '') === verificationStatus : true))
      .filter((r) => {
        if (!query) return true
        const hay = `${r.company} ${r.title} ${r.track ?? ''} ${r.location ?? ''}`.toLowerCase()
        return hay.includes(query)
      })
      .sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
  }, [pipeline, mcState, query])

  function parseLocalDate(value?: string) {
    if (!value) return null as number | null
    const m = /^\s*(\d{4})-(\d{2})-(\d{2})\s*$/.exec(value)
    if (!m) return null
    const dt = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
    dt.setHours(0, 0, 0, 0)
    return dt.getTime()
  }

  const todayFilteredRoles = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayMs = today.getTime()

    return baseFilteredRoles
      .filter((r) => r.stage !== 'Closed-Lost')
      .filter((r) => {
        const ms = parseLocalDate(r.nextActionDate)
        return ms != null && ms <= todayMs
      })
      .sort((a, b) => {
        const pa = a.priority ?? 0
        const pb = b.priority ?? 0
        if (pb !== pa) return pb - pa
        const da = parseLocalDate(a.nextActionDate) ?? Number.POSITIVE_INFINITY
        const db = parseLocalDate(b.nextActionDate) ?? Number.POSITIVE_INFINITY
        if (da !== db) return da - db
        return (a.company ?? '').localeCompare(b.company ?? '')
      })
  }, [baseFilteredRoles])

  const scope = (mcState?.scope ?? 'all') as 'all' | 'today'
  const visibleRoles = scope === 'today' ? todayFilteredRoles : baseFilteredRoles

  const tracks = useMemo(() => {
    const set = new Set<string>()
    for (const r of roles) if (r.track) set.add(r.track)
    return Array.from(set).sort()
  }, [roles])

  const stats = useMemo(() => {
    const stageCounts: Record<string, number> = {}
    let needsAction = 0
    let dueToday = 0

    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const todayMs = today.getTime()

    for (const r of roles) {
      stageCounts[r.stage] = (stageCounts[r.stage] || 0) + 1
      if (r.verificationStatus === 'unverified' || r.verificationStatus === 'stale') needsAction++
      const ms = parseLocalDate(r.nextActionDate)
      if (r.stage !== 'Closed-Lost' && ms != null && ms <= todayMs) dueToday++
    }
    return { total: roles.length, stageCounts, needsAction, dueToday }
  }, [roles])

  async function persistState(next: MCState) {
    setMcState(next)
    await saveState(next)
  }

  async function updateRole(patch: Partial<Role>) {
    if (!pipeline || !selectedRole) return
    const now = new Date().toISOString().slice(0, 10)
    const next: Pipeline = {
      ...pipeline,
      roles: pipeline.roles.map((r) => (r.id === selectedRole.id ? { ...r, ...patch, lastTouched: now } : r)),
    }
    setPipeline(next)
    setStatus('Saving…')
    setError('')
    try {
      await savePipeline(next)
      setStatus('Saved')
      setTimeout(() => setStatus(''), 800)
    } catch (e: any) {
      setError(String(e?.message ?? e))
      setStatus('')
    }
  }

  async function moveRoleStage(roleId: string, nextStage: Stage) {
    if (!pipeline) return
    const now = new Date().toISOString().slice(0, 10)
    const next: Pipeline = {
      ...pipeline,
      roles: pipeline.roles.map((r) => (r.id === roleId ? { ...r, stage: nextStage, lastTouched: now } : r)),
    }
    setPipeline(next)
    setStatus('Saving…')
    setError('')
    try {
      await savePipeline(next)
      setStatus('Saved')
      setTimeout(() => setStatus(''), 800)
    } catch (e: any) {
      setError(String(e?.message ?? e))
      setStatus('')
    }
  }

  async function addRole() {
    if (!pipeline) return
    const id = `role-${Date.now()}`
    const newRole: Role = {
      id,
      company: 'New Company',
      title: 'New Role',
      stage: 'Lead',
      notes: '',
    }
    const next: Pipeline = { ...pipeline, roles: [newRole, ...pipeline.roles] }
    setPipeline(next)
    setSelectedRoleId(id)
    setStatus('Saving…')
    try {
      await savePipeline(next)
      if (mcState) await persistState({ ...mcState, lastOpenedRoleId: id })
      setStatus('Saved')
      setTimeout(() => setStatus(''), 800)
    } catch (e: any) {
      setError(String(e?.message ?? e))
      setStatus('')
    }
  }

  async function deleteRole() {
    if (!pipeline || !selectedRole) return
    const next: Pipeline = { ...pipeline, roles: pipeline.roles.filter((r) => r.id !== selectedRole.id) }
    setPipeline(next)
    setSelectedRoleId(next.roles[0]?.id ?? null)
    setStatus('Saving…')
    try {
      await savePipeline(next)
      setStatus('Deleted')
      setTimeout(() => setStatus(''), 800)
    } catch (e: any) {
      setError(String(e?.message ?? e))
      setStatus('')
    }
  }

  async function handleSelectRole(id: string) {
    setSelectedRoleId(id)
    if (mcState) await persistState({ ...mcState, lastOpenedRoleId: id })
  }

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!visibleRoles.length) return
      if (e.key === 'Escape') {
        setSelectedRoleId(null)
        return
      }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA' || (e.target as HTMLElement)?.tagName === 'SELECT') return
        e.preventDefault()
        const idx = visibleRoles.findIndex((r) => r.id === selectedRoleId)
        const next = e.key === 'ArrowDown' ? Math.min(idx + 1, visibleRoles.length - 1) : Math.max(idx - 1, 0)
        const role = visibleRoles[next]
        if (role) {
          setSelectedRoleId(role.id)
          if (mcState) persistState({ ...mcState, lastOpenedRoleId: role.id })
        }
      }
    },
    [visibleRoles, selectedRoleId, mcState]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  if (error && !pipeline) {
    return (
      <div className="min-h-screen bg-console-bg text-console-text p-6 max-w-3xl">
        <h1 className="text-xl font-semibold tracking-tight">Career Mission Control</h1>
        <p className="mt-4 text-red-400">{error}</p>
        <p className="mt-2 text-sm text-console-textMuted">
          Ensure <code className="px-1.5 py-0.5 bg-console-card rounded text-console-accent font-mono text-xs">career/pipeline.json</code> exists and is valid JSON.
        </p>
      </div>
    )
  }

  if (!pipeline || !mcState) {
    return (
      <div className="min-h-screen bg-console-bg flex items-center justify-center">
        <div className="text-sm text-console-textMuted">Loading pipeline…</div>
      </div>
    )
  }

  const view = mcState.view ?? 'list'
  const visibleStages: Stage[] = (mcState.filters.stage ? [mcState.filters.stage as Stage] : pipeline.stages) as Stage[]

  return (
    <div className="min-h-screen bg-console-bg text-console-text">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-console-border bg-console-bg/95 backdrop-blur-sm">
        <div className="mx-auto max-w-[1400px] px-5 py-3 flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold tracking-tight text-console-accent">Career Mission Control</div>
            <div className="text-[11px] text-console-textDim">Pipeline operator console</div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={addRole}
              className="text-[11px] px-3 py-1.5 rounded bg-console-accent text-console-bg font-semibold hover:bg-console-accent/90 transition-colors"
            >
              + Add Role
            </button>

            <div className="hidden sm:flex items-center gap-2">
              <div className="flex items-center gap-0.5 rounded border border-console-border bg-console-card p-0.5">
                <button
                  className={cx(
                    'text-[11px] px-2.5 py-1 rounded transition-colors',
                    view === 'list' ? 'bg-console-accent text-console-bg font-semibold' : 'text-console-textMuted hover:text-console-text'
                  )}
                  onClick={() => persistState({ ...mcState, view: 'list' })}
                >
                  List
                </button>
                <button
                  className={cx(
                    'text-[11px] px-2.5 py-1 rounded transition-colors',
                    view === 'kanban' ? 'bg-console-accent text-console-bg font-semibold' : 'text-console-textMuted hover:text-console-text'
                  )}
                  onClick={() => persistState({ ...mcState, view: 'kanban' })}
                >
                  Kanban
                </button>
              </div>

              <div className="flex items-center gap-0.5 rounded border border-console-border bg-console-card p-0.5" title="Theme">
                <button
                  className={cx(
                    'text-[11px] px-2.5 py-1 rounded transition-colors',
                    (mcState.theme ?? 'dark') === 'dark'
                      ? 'bg-console-accent text-console-bg font-semibold'
                      : 'text-console-textMuted hover:text-console-text'
                  )}
                  onClick={() => persistState({ ...mcState, theme: 'dark' })}
                >
                  Dark
                </button>
                <button
                  className={cx(
                    'text-[11px] px-2.5 py-1 rounded transition-colors',
                    (mcState.theme ?? 'dark') === 'light'
                      ? 'bg-console-accent text-console-bg font-semibold'
                      : 'text-console-textMuted hover:text-console-text'
                  )}
                  onClick={() => persistState({ ...mcState, theme: 'light' })}
                >
                  Light
                </button>
              </div>
            </div>

            {status && <span className="text-[11px] text-console-accent">{status}</span>}
            {error && <span className="text-[11px] text-red-400">{error}</span>}
          </div>
        </div>
      </header>

      {/* Stats Bar */}
      <div className="border-b border-console-border bg-console-card/50">
        <div className="mx-auto max-w-[1400px] px-5 py-2 flex items-center gap-4 text-[11px] overflow-x-auto">
          <span className="text-console-textMuted">
            Total: <span className="text-console-text font-semibold">{stats.total}</span>
          </span>
          <span className="text-console-border">|</span>
          {pipeline.stages.map((s) => (
            <span key={s} className="text-console-textMuted whitespace-nowrap">
              {s}: <span className="text-console-text">{stats.stageCounts[s] || 0}</span>
            </span>
          ))}
          <span className="text-console-border">|</span>
          <span className={cx('whitespace-nowrap', stats.needsAction > 0 ? 'text-amber-400' : 'text-console-textMuted')}>
            Needs action: <span className="font-semibold">{stats.needsAction}</span>
          </span>
          <span className="text-console-border">|</span>
          <span className={cx('whitespace-nowrap', stats.dueToday > 0 ? 'text-console-accent' : 'text-console-textMuted')}>
            Due Today: <span className="font-semibold">{stats.dueToday}</span>
          </span>
          <span className="text-console-border">|</span>
          <span className={cx('whitespace-nowrap', duplicateCompanies.size > 0 ? 'text-orange-400' : 'text-console-textMuted')}>
            Duplicates: <span className="font-semibold">{duplicateCompanies.size}</span>
          </span>
        </div>
      </div>

      <main className="mx-auto max-w-[1400px] px-5 py-5 grid grid-cols-12 gap-4">
        {/* Left: filters + list/kanban */}
        <section className="col-span-12 md:col-span-5">
          <div className="rounded-lg border border-console-border bg-console-card p-4">
            <FilterBar
              mcState={mcState}
              stages={pipeline.stages}
              tracks={tracks}
              scope={scope}
              onStateChange={persistState}
            />

            {view === 'list' ? (
              <div ref={listRef} className="mt-4 space-y-1 max-h-[calc(100vh-240px)] overflow-y-auto">
                {visibleRoles.map((r) => (
                  <RoleCard
                    key={r.id}
                    role={r}
                    isSelected={r.id === selectedRoleId}
                    isDuplicate={duplicateCompanies.has(r.company.toLowerCase().trim())}
                    variant="list"
                    onSelect={handleSelectRole}
                  />
                ))}
                {visibleRoles.length === 0 && (
                  <div className="text-xs text-console-textDim py-8 text-center">
                    {scope === 'today' ? 'No roles due today (under current filters)' : 'No roles match filters'}
                  </div>
                )}
              </div>
            ) : (
              <KanbanBoard
                stages={visibleStages}
                roles={visibleRoles}
                selectedRoleId={selectedRoleId}
                duplicateCompanies={duplicateCompanies}
                onSelectRole={handleSelectRole}
                onMoveRoleStage={moveRoleStage}
              />
            )}
          </div>
        </section>

        {/* Right: detail */}
        <section className="col-span-12 md:col-span-7">
          <RoleDetailDrawer
            role={selectedRole}
            pipeline={pipeline}
            isDuplicate={selectedRole ? duplicateCompanies.has(selectedRole.company.toLowerCase().trim()) : false}
            onUpdateRole={updateRole}
            onDeleteRole={deleteRole}
          />
        </section>
      </main>
    </div>
  )
}
