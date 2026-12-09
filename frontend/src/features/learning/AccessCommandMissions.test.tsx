import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { AttributeCircuit, ResourceAccessAtlas } from './AccessAtlas'
import { AuthorityFoundry } from './AuthorityFoundry'
import { InvocationCutaway, ProxyBoundaryChallenge } from './MethodCutaway'
import { OwnershipLedger } from './OwnershipLens'
import { TeamRosterReplay } from './TeamScopeSieve'
import { AuditReceiptBench } from './AuthorizationBlueprint'

const press = (name: string | RegExp) => fireEvent.click(screen.getByRole('button',{name}))
const status = (copy: string) => expect(screen.getByRole('status')).toHaveTextContent(copy)

it('separates role, ownership and current team scope along the same map', () => {
  const report=vi.fn()
  render(<ResourceAccessAtlas report={report}/>)
  press(/^South brief/);status('permitted by Reader role')
  press('Own records');status('denied by Own records')
  press(/^North brief/);status('permitted by Own records')
  press(/^North queue/);status('denied by Own records')
  press('North team');status('permitted by North team')
  press(/^South brief/);status('denied by North team')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires one successful conjunction and all three separate negative controls', () => {
  const report=vi.fn()
  render(<AttributeCircuit report={report}/>)
  press(/^Same workspace/);press(/^Approved window/);status('All required facts agree')
  press(/^Export grant/);status('First missing input: Export grant')
  press(/^Export grant/);press(/^Same workspace/);status('First missing input: Same workspace')
  press(/^Same workspace/);press(/^Approved window/);status('First missing input: Approved window')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('does not infer a capability from the explicitly reachable role', () => {
  const report=vi.fn()
  render(<AuthorityFoundry report={report}/>)
  press('Inspect decision');status('Deny · requires ROLE_REVIEWER')
  press('Connect lead → reviewer');status('Permit · requires ROLE_REVIEWER')
  press('Use exact capability check');status('Deny · requires review:write')
  press('Assign review:write');status('Permit · requires review:write')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('verifies a before guard prevents invocation and an after guard withholds a result later', () => {
  render(<InvocationCutaway report={vi.fn()}/>)
  press('Enter proxied call');press('Step to next phase')
  status('Denied before target invocation')
  expect(screen.getByText('bodyCalls = 0',{exact:true})).toBeVisible()
  press('Post-authorization');press('Enter proxied call')
  for(let i=0;i<3;i++)press('Step to next phase')
  status('Denied after target invocation')
  expect(screen.getByText('bodyCalls = 1',{exact:true})).toBeVisible()
})

it('observes the same service operation with both callers after repairing the proxy path', () => {
  const report=vi.fn()
  render(<ProxyBoundaryChallenge report={report}/>)
  press('Worker · no grant');status('local self-invocation · body invoked')
  press('Invoke this.assign(…)')
  press('Controller · no grant');status('crosses proxy · body withheld')
  press('Worker · no grant');status('crosses proxy · body withheld')
  press('Controller · grant');press('Worker · grant')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps an owned change, denied next-record update and read-only override separate', () => {
  const report=vi.fn()
  render(<OwnershipLedger report={report}/>)
  press('Update');status('only the selected record status changed')
  press('Update');status('stored rows unchanged')
  press('Delete');status('denied')
  press(/^N-27/);press('Update');status('denied · stored rows unchanged')
  press('Use read-only administrator override');press('Read');status('permitted')
  press('Delete');status('denied')
  press('Use Ada’s owner rule');press(/^N-16/);press('Assign Ada an own-delete grant');press('Delete')
  status('permitted · only the selected record status changed')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('preserves owner and administrator paths when the authoritative manager scope changes', () => {
  const report=vi.fn()
  render(<TeamRosterReplay report={report}/>)
  press('Evaluate N-42');status('retained')
  press('Move Lea to South');press('Evaluate N-42');status('retained · effective workspace North')
  press('Use authoritative roster');press('Evaluate N-42');status('filtered · effective workspace South')
  press('Owner');press('Evaluate N-42');status('retained')
  press('Administrator');press('Evaluate N-42');status('retained')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('withholds a receipt containing sensitive fields and verifies a safe four-case projection', () => {
  const report=vi.fn()
  render(<AuditReceiptBench report={report}/>)
  press('Validate this receipt');status('Receipt withheld')
  for(const field of ['Raw credential','Record payload','Policy revision','Short decision reason'])press(field)
  press('Validate this receipt');status('Denied by the domain policy')
  press('Trusted scope does not match');press('Validate this receipt');status('Allowed by the domain policy')
  press('Source: HTTP intake');press('Validate this receipt')
  press('Trusted scope matches');press('Validate this receipt')
  expect(screen.queryByText('[fixture credential · sensitive]')).not.toBeInTheDocument()
  expect(report).toHaveBeenLastCalledWith(true)
})
