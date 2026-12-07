
export type Catalog = 'ledger' | 'ledger_stage'
export type Client = 'desktop' | 'service'
export type Scope = 'native' | 'all'
export type Stage = 0 | 1 | 2 | 3

type Receipt =
  | { id: string; kind: 'sql'; client: Client; catalog: Catalog; role: 'analyst' | 'ledger_app'; binding: number }
  | { id: 'build'; kind: 'build' }
  | { id: 'runtime'; kind: 'runtime' }

export interface Investigation {
  catalog: Catalog
  binding: number
  stages: Record<Client, Stage>
  receipts: Receipt[]
  attached: string[]
  recommendation: Scope | null
}

export type Action =
  | { kind: 'step'; client: Client; direction: 1 | -1 }
  | { kind: 'bind'; catalog: Catalog }
  | { kind: 'probe'; probe: 'build' | 'runtime' }
  | { kind: 'attach'; id: string }
  | { kind: 'recommend'; scope: Scope }

export function beginInvestigation(): Investigation {
  return {
    catalog: 'ledger_stage', binding: 0, stages: { desktop: 3, service: 1 }, attached: [], recommendation: null,
    receipts: [{ id: 'desktop', kind: 'sql', client: 'desktop', catalog: 'ledger', role: 'analyst', binding: 0 }],
  }
}

export function investigate(previous: Investigation, action: Action): Investigation {
  switch (action.kind) {
    case 'bind':
      return action.catalog === previous.catalog ? previous : {
        ...previous, catalog: action.catalog, binding: previous.binding + 1,
        stages: { ...previous.stages, service: 0 }, recommendation: null,
      }
    case 'step': {
      const before = previous.stages[action.client]
      const stage = (before === 3 && action.direction === 1 ? 0 : Math.max(0, before + action.direction)) as Stage
      const id = 'sql-' + previous.binding
      const receipts = action.client === 'service' && stage === 3 && !previous.receipts.some(receipt => receipt.id === id)
        ? [...previous.receipts, { id, kind: 'sql', client: 'service', catalog: previous.catalog, role: 'ledger_app', binding: previous.binding } satisfies Receipt]
        : previous.receipts
      return { ...previous, stages: { ...previous.stages, [action.client]: stage }, receipts }
    }
    case 'probe': {
      const { probe } = action
      if (previous.receipts.some(receipt => receipt.id === probe)) return previous
      const receipt = probe === 'build' ? { id: 'build', kind: 'build' } as const : { id: 'runtime', kind: 'runtime' } as const
      return { ...previous, receipts: [...previous.receipts, receipt] }
    }
    case 'attach':
      if (!previous.receipts.some(receipt => receipt.id === action.id)) return previous
      return { ...previous, attached: previous.attached.includes(action.id)
        ? previous.attached.filter(id => id !== action.id) : [...previous.attached, action.id] }
    case 'recommend':
      return { ...previous, recommendation: action.scope }
  }
}

export function evaluateHandoff(state: Investigation): { tone: 'pending' | 'limit' | 'ready'; message: string } {
  if (!state.recommendation) return { tone: 'pending', message: 'The green connection alone does not support a handoff.' }

  const current = state.receipts.find(receipt => receipt.kind === 'sql' && receipt.client === 'service' && receipt.binding === state.binding)
  const observedStaging = state.receipts.some(receipt => receipt.kind === 'sql' && receipt.client === 'service' && receipt.catalog === 'ledger_stage')
  let gap: string
  if (!current) gap = 'There is no SQL receipt for the current service binding. Trace the service through to a new query result.'
  else if (current.kind !== 'sql' || current.catalog !== 'ledger' || current.role !== 'ledger_app') gap = 'The query passed against staging. W17 requires ledger as ledger_app.'
  else if (!observedStaging) gap = 'The current query is valid. Reproduce the staging observation to explain the misleading green connection.'
  else if (!state.attached.includes(current.id)) gap = 'Attach the current Spring Boot receipt. A desktop or previous binding receipt cannot prove this configuration.'
  else if (!state.attached.includes('build')) gap = 'Attach the clean package receipt for W17. The SQL receipt does not establish that the build ran.'
  else if (!state.attached.includes('runtime')) gap = 'Probe the container runtime and attach its receipt to establish the scope of verification.'
  else if (state.recommendation === 'all') gap = 'The engine is unavailable and zero container cases ran. The evidence supports only the native baseline.'
  else return { tone: 'ready', message: 'Native baseline ready. W17 packaged, three unit tests ran, and Spring Boot queried ledger as ledger_app. Container integration remains unexecuted.' }

  return { tone: 'limit', message: gap }
}

export function describeReceipt(receipt: Receipt, binding: number) {
  if (receipt.kind === 'build') return { client: 'Maven', value: 'W17 packaged · 3 unit tests passed', detail: 'Clean package', tone: 'ok' }
  if (receipt.kind === 'runtime') return { client: 'Container runtime', value: 'Engine unavailable · 0 cases run', detail: 'Integration deferred', tone: 'limit' }
  const desktop = receipt.client === 'desktop'
  const stale = !desktop && receipt.binding !== binding
  return {
    client: desktop ? 'DataGrip' : 'Spring Boot', value: receipt.catalog + ' / ' + receipt.role,
    detail: desktop ? 'SQL · Desktop data source' : stale ? 'SQL · Previous binding' : receipt.catalog === 'ledger' ? 'SQL · Required database' : 'SQL · Different database',
    tone: stale || receipt.catalog === 'ledger_stage' ? 'limit' : 'ok',
  }
}
