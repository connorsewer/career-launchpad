import type React from 'react'
import { useMemo, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'

import { cx, STAGE_COLORS, type Role, type Stage } from '../types'
import RoleCard from './RoleCard'

type Props = {
  stages: Stage[]
  roles: Role[]
  selectedRoleId: string | null
  duplicateCompanies: Set<string>
  onSelectRole: (id: string) => void
  onMoveRoleStage: (roleId: string, nextStage: Stage) => void
}

function stageDropId(stage: Stage) {
  return `stage:${stage}`
}

function stageFromDropId(id: string): Stage | null {
  const m = /^stage:(.+)$/.exec(id)
  return (m?.[1] as Stage) ?? null
}

function StageColumn({
  stage,
  count,
  children,
}: {
  stage: Stage
  count: number
  children: React.ReactNode
}) {
  const { setNodeRef, isOver, active } = useDroppable({ id: stageDropId(stage) })

  const colorClass = STAGE_COLORS[stage]?.split(' ')[1] || 'text-console-textMuted'
  const isActive = Boolean(active)

  return (
    <div
      ref={setNodeRef}
      className={cx(
        'min-w-[220px] max-w-[220px] shrink-0 rounded-lg',
        isActive && 'ring-1 ring-console-border/60',
        isOver && 'ring-2 ring-console-accent'
      )}
    >
      <div className="flex items-center justify-between mb-2 px-0.5">
        <div className={cx('text-[10px] font-semibold uppercase tracking-wider', colorClass)}>{stage}</div>
        <div className="text-[10px] text-console-textDim font-mono">{count}</div>
      </div>

      <div
        className={cx(
          'space-y-1.5 min-h-[40px] rounded border border-console-border/60 p-1.5 bg-console-bg/20',
          isOver ? 'border-console-accent bg-console-accent/5' : 'border-console-border/60'
        )}
      >
        {children}
      </div>
    </div>
  )
}

function DraggableKanbanCard({
  role,
  isSelected,
  isDuplicate,
  onSelect,
  disabled,
}: {
  role: Role
  isSelected: boolean
  isDuplicate: boolean
  onSelect: (id: string) => void
  disabled?: boolean
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: role.id,
    disabled,
  })

  const style: React.CSSProperties = {
    transform: CSS.Translate.toString(transform),
  }

  return (
    <div ref={setNodeRef} style={style} className={cx(isDragging && 'opacity-40')}
    >
      <RoleCard
        role={role}
        isSelected={isSelected}
        isDuplicate={isDuplicate}
        variant="kanban"
        onSelect={onSelect}
        buttonProps={{
          ...attributes,
          ...listeners,
          // Avoid accidental click-selection when the user intended to drag.
          onClick: (e) => {
            if (isDragging) e.preventDefault()
          },
          className: cx('cursor-grab active:cursor-grabbing touch-none', isDragging && 'cursor-grabbing'),
        }}
      />
    </div>
  )
}

export default function KanbanBoard({
  stages,
  roles,
  selectedRoleId,
  duplicateCompanies,
  onSelectRole,
  onMoveRoleStage,
}: Props) {
  const [activeRoleId, setActiveRoleId] = useState<string | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    })
  )

  const byId = useMemo(() => {
    const map = new Map<string, Role>()
    for (const r of roles) map.set(r.id, r)
    return map
  }, [roles])

  const activeRole = activeRoleId ? byId.get(activeRoleId) ?? null : null

  function onDragStart(e: DragStartEvent) {
    setActiveRoleId(String(e.active.id))
  }

  function onDragEnd(e: DragEndEvent) {
    const activeId = String(e.active.id)
    const overId = e.over?.id ? String(e.over.id) : null
    setActiveRoleId(null)

    if (!overId) return

    const role = byId.get(activeId)
    if (!role) return

    const nextStage = stageFromDropId(overId)
    if (!nextStage) return
    if (nextStage === role.stage) return

    onMoveRoleStage(activeId, nextStage)
  }

  return (
    <div className="mt-4">
      <DndContext sensors={sensors} onDragStart={onDragStart} onDragEnd={onDragEnd}>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {stages.map((stage) => {
            const stageRoles = roles
              .filter((r) => r.stage === stage)
              .sort((a, b) => (b.score ?? -1) - (a.score ?? -1))

            return (
              <StageColumn key={stage} stage={stage} count={stageRoles.length}>
                {stageRoles.map((r) => (
                  <DraggableKanbanCard
                    key={r.id}
                    role={r}
                    isSelected={r.id === selectedRoleId}
                    isDuplicate={duplicateCompanies.has(r.company.toLowerCase().trim())}
                    onSelect={onSelectRole}
                  />
                ))}
                {stageRoles.length === 0 && (
                  <div className="text-[10px] text-console-textDim border border-dashed border-console-border rounded p-3 text-center">
                    Drop here
                  </div>
                )}
              </StageColumn>
            )
          })}
        </div>

        <DragOverlay>
          {activeRole ? (
            <div className="w-[220px]">
              <RoleCard
                role={activeRole}
                isSelected={false}
                isDuplicate={duplicateCompanies.has(activeRole.company.toLowerCase().trim())}
                variant="kanban"
                onSelect={() => {}}
                buttonProps={{
                  className: 'opacity-90 border-console-accent bg-console-accent/10 cursor-grabbing',
                }}
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  )
}
