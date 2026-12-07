
import { describe, expect, it } from 'vitest'
import { beginInvestigation, evaluateHandoff, investigate, type Action, type Investigation } from './westQuayModel'

function perform(state: Investigation, ...actions: Action[]) {
  return actions.reduce(investigate, state)
}

const advance = { kind: 'step', client: 'service', direction: 1 } as const
const native = { kind: 'recommend', scope: 'native' } as const
const rewire = { kind: 'bind', catalog: 'ledger' } as const
const attach = (id: string): Action => ({ kind: 'attach', id })

describe('West Quay handoff evidence', () => {
  it('requires execution and distinguishes a successful staging query from the desktop observation', () => {
    const initial = beginInvestigation()
    expect(evaluateHandoff(perform(initial, native)).message).toContain('no SQL receipt')
    const stage = perform(initial, advance, advance, native)
    expect(stage.receipts).toContainEqual(expect.objectContaining({ client:'service', catalog:'ledger_stage', role:'ledger_app', binding:0 }))
    expect(evaluateHandoff(stage).message).toContain('passed against staging')
    expect(initial.receipts).toHaveLength(1)
  })

  it('invalidates SQL from a previous binding even if the selected catalog is the same again', () => {
    const changed = perform(beginInvestigation(), advance, advance, rewire, advance, advance, advance, attach('sql-1'))
    const revisited = perform(changed, {kind:'bind',catalog:'ledger_stage'}, rewire, native)
    expect(revisited.receipts).toHaveLength(3)
    expect(revisited.attached).toEqual(['sql-1'])
    expect(revisited.binding).toBe(3)
    expect(evaluateHandoff(revisited).message).toContain('no SQL receipt for the current')
  })

  it('requires the original diagnosis, current attached SQL, build and runtime limit before completing', () => {
    const repairedFirst = perform(beginInvestigation(), rewire, advance, advance, advance, native)
    expect(evaluateHandoff(repairedFirst).message).toContain('Reproduce the staging observation')
    const ready = perform(beginInvestigation(), advance, advance, rewire, advance, advance, advance, attach('desktop'), native)
    expect(evaluateHandoff(ready).message).toContain('Attach the current Spring Boot receipt')
    const withSql = perform(ready, attach('sql-1'))
    expect(evaluateHandoff(withSql).message).toContain('clean package')
    const withBuild = perform(withSql, {kind:'probe',probe:'build'}, attach('build'))
    expect(evaluateHandoff(withBuild).message).toContain('Probe the container runtime')
    const withRuntime = perform(withBuild, {kind:'probe',probe:'runtime'}, attach('runtime'))
    expect(evaluateHandoff(withRuntime).tone).toBe('ready')
    expect(evaluateHandoff(perform(withRuntime,{kind:'recommend',scope:'all'})).message).toContain('zero container cases ran')
    expect(evaluateHandoff(perform(withRuntime,attach('sql-1'))).tone).toBe('limit')
  })
})
