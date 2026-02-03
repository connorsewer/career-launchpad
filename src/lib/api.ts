export async function getPipeline() {
  const res = await fetch('/pipeline.json')
  if (!res.ok) throw new Error(`GET /pipeline.json failed: ${res.status}`)
  return res.json()
}

export async function savePipeline(pipeline: unknown) {
  const res = await fetch('/api/pipeline', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(pipeline),
  })
  if (!res.ok) throw new Error(`POST /api/pipeline failed: ${res.status}`)
  return res.json()
}

export async function getState() {
  const res = await fetch('/state.json')
  if (!res.ok) throw new Error(`GET /state.json failed: ${res.status}`)
  return res.json()
}

export async function saveState(state: unknown) {
  const res = await fetch('/api/state', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(state),
  })
  if (!res.ok) throw new Error(`POST /api/state failed: ${res.status}`)
  return res.json()
}
