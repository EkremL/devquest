
import { describe, expect, it } from 'vitest'
import { bootFixture, bootTrace, queryFor, responseFor } from './bootLabModel'

describe('modeled startup evidence',()=>{
  it('stops before creating a context when the fixture rejects an override',()=>{
    const config={...bootFixture,managed:false}
    expect(bootTrace(config)).toMatchObject([{name:'Resolve',status:'blocked'}])
    expect(responseFor(config,'live')).toBe('No HTTP listener')
  })
  it('distinguishes an explicit SQL startup gate from deferred datasource use',()=>{
    const deferred={...bootFixture,databaseOnline:false}
    expect(bootTrace(deferred).at(-1)?.name).toBe('Listen')
    expect(responseFor(deferred,'live')).toBe('200 · alive')
    expect(queryFor(deferred)).toContain('connection refused')
    const gated={...deferred,eagerDatabase:true}
    expect(bootTrace(gated).at(-1)).toMatchObject({name:'Require database',status:'blocked'})
    expect(responseFor(gated,'live')).toBe('No HTTP listener')
  })
  it('distinguishes an absent handler from an HTTP Basic challenge',()=>{
    expect(responseFor({...bootFixture,scan:false},'live')).toContain('404')
    expect(responseFor({...bootFixture,scan:false,publicLive:false},'live')).toContain('401')
    expect(responseFor(bootFixture,'private')).toContain('401')
    expect(queryFor({...bootFixture,catalog:'ledger_stage'})).toContain('ledger_stage / ledger_app')
  })
})
