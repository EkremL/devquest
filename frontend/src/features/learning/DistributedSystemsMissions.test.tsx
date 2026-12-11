import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DelegationDispatch } from './DelegationDispatch'
import { RevisableArchitectureMap } from './EvidenceTopologyReview'
import { GrantRolloutReview } from './GrantDeliveryBoard'
import { IdentityLifecycleGraph } from './IdentityLifecycleGraph'
import { GatewayControlProof } from './IngressDecisionLanes'
import { OAuthHandoffTheater } from './OAuthHandoffTheater'
import { OidcIndependentVerdicts } from './OidcEvidenceInbox'
import { VerifierCacheTimeline } from './VerifierCacheTimeline'
import { RotateWorkloadEvidence } from './WorkloadTrustCircuit'

const press=(...names:(string|RegExp)[])=>names.forEach(name=>fireEvent.click(screen.getByRole('button',{name})))
const status=(value:string)=>expect(screen.getByRole('status')).toHaveTextContent(value)

it('keeps domain authorization separate during a key rollout',()=>{
  const report=vi.fn()
  render(<GrantRolloutReview report={report}/>)
  press('Current Reports owner')
  expect(screen.getByText('Trusted K2 has not arrived')).toBeVisible()
  press('Provision K2 alongside K1','Current Reports owner','Older Reports grant','Wrong recipient','Different issuer','Non-owner at Reports')
  expect(screen.getByText('Verified · record permission refused')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes an existing trusted key from a cold verifier or expired cache',()=>{
  render(<VerifierCacheTimeline report={vi.fn()}/>)
  press('T+06','Grant K1','Pause publication','Probe both verifiers')
  status('Warehouse verified with approved key. Port key required')
  press('T+09','Probe both verifiers')
  status('Warehouse key required')
})

it('checks the trusted ingress and the resource decision independently',()=>{
  const report=vi.fn()
  render(<GatewayControlProof report={report}/>)
  press('Verified owner via gateway')
  expect(screen.getByText(/will not accept relay/)).toBeVisible()
  press('Configure the approved ingress peer','Verified owner via gateway','Verified peer via gateway','Unexpected ingress source','Client-supplied identity metadata')
  expect(screen.getByText('Trusted relay · record permission refused')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('does not treat a represented subject as the actor or recipient',()=>{
  render(<DelegationDispatch report={vi.fn()}/>)
  press(/^Deliver to Archive index/)
  status('expects a different audience')
  press('Exchanged grant',/^Deliver to Archive index/)
  status('recognizes this scoped contract')
  expect(screen.getByText('Reports service')).toBeVisible()
  expect(screen.getByText('Person U-34')).toBeVisible()
})

it('requires independent proof after workload peer rotation',()=>{
  const report=vi.fn()
  render(<RotateWorkloadEvidence report={report}/>)
  press('New peer, background job','Overlap both generations','Retired peer','Retire old material')
  press('New peer, background job','Retired peer','New peer, delegated record')
  expect(report).not.toHaveBeenLastCalledWith(true)
  press('Verified peer, no user delegation')
  expect(screen.getByText('Peer verified · user delegation required')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('stops the OAuth transaction before redemption when callback correlation fails',()=>{
  render(<OAuthHandoffTheater report={vi.fn()}/>)
  press('Wrong callback state','Advance protocol message','Advance protocol message','Advance protocol message')
  status('Callback correlation refused')
  expect(screen.getByRole('button',{name:'Advance protocol message'})).toBeDisabled()
  expect(screen.getAllByText('Skipped')).toHaveLength(2)
})

it('evaluates an authorized-party mismatch independently of API access',()=>{
  render(<OidcIndependentVerdicts report={vi.fn()}/>)
  press('Different authorized party','Inspect next identity check','Inspect next identity check')
  status('Authorized-party mismatch')
  expect(screen.getByText('Authorized read available')).toBeVisible()
})

it('keeps an in-window local grant distinct from disabled directory state',()=>{
  render(<IdentityLifecycleGraph report={vi.fn()}/>)
  press('Disable account','Check new sign-in','Check already issued grant','Check live status')
  expect(screen.getByText(/New sign-in held/)).toBeVisible()
  expect(screen.getByText(/existing grant remains/)).toBeVisible()
  press('Advance past grant expiry','Check already issued grant')
  expect(screen.getByText('Local grant expired')).toBeVisible()
})

it('preserves confirmed edges when later records change the verification actor',()=>{
  const report=vi.fn()
  render(<RevisableArchitectureMap report={report}/>)
  press('Identity layer','Grant issuer','Gateway','Reports service','Gateway','Gateway','Review map against receipts')
  press('Open the later receipt','Review map against receipts')
  expect(report).not.toHaveBeenLastCalledWith(true)
  press('Gateway','Gateway','Reports service','Reports service','Review map against receipts')
  status('Revised model supported. Secret custody remains unknown.')
  expect(report).toHaveBeenLastCalledWith(true)
})
