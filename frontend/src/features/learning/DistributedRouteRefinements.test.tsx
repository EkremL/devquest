import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { GatewayHandoffWorkbench, GatewaySwitchboard } from './GatewaySwitchboard'
import { DelegatedActorReconciliation, DelegationWorkshop } from './DelegationWorkshop'
import { WorkloadCredentialShelf, WorkloadIdentityBench } from './WorkloadIdentityBench'
import { OAuthProtocolConsole, OAuthRedemptionDocket } from './OAuthProtocolConsole'

function choose(...names: string[]) {
  for (const name of names) fireEvent.click(screen.getByRole('button', { name }))
}
const status = () => screen.getByRole('status')

describe('Gateway switchboard', () => {
  it('requires a correct causal prediction at both ingress and resource boundaries', () => {
    const report = vi.fn()
    render(<GatewaySwitchboard report={report} />)
    choose('Predict record denial', 'Send through switchboard')
    expect(status()).toHaveTextContent('0/3 causal checks')
    choose('Predict route failure', 'Send through switchboard', 'Route through Standby', 'Predict read allowed', 'Send through switchboard')
    expect(status()).toHaveTextContent('Reports confirmed current ownership')
    choose('Colleague report', 'Predict record denial', 'Send through switchboard')
    expect(status()).toHaveTextContent('Reports withheld the colleague’s record')
    expect(report).toHaveBeenLastCalledWith(true)
  })
  it('holds incomplete projections and independently proves both receiving policies', () => {
    const report = vi.fn()
    render(<GatewayHandoffWorkbench report={report} />)
    choose('Verify Reports handoff')
    expect(status()).toHaveTextContent('Nothing was relayed')
    const [verified, caller, subject] = screen.getAllByRole('combobox')
    fireEvent.change(verified, { target:{ value:'Relay unchanged' } })
    fireEvent.change(caller, { target:{ value:'Quarantine' } })
    fireEvent.change(subject, { target:{ value:'Internal metadata' } })
    choose('Verify Reports handoff', 'Compare Archive handoff')
    expect(screen.getByText(/Archive refused/)).toBeInTheDocument()
    expect(report).toHaveBeenLastCalledWith(true)
  })
})

describe('Delegation workshop', () => {
  it('retains original audience, refuses excess scope and accepts the scoped signed-context alternative', () => {
    const report = vi.fn()
    render(<DelegationWorkshop report={report} />)
    choose('Send for verification', 'Authorized exchange', 'Billing ledger', 'Send for verification')
    expect(status()).toHaveTextContent('intended-use boundary')
    choose('Request index:admin', 'Send for verification')
    expect(status()).toHaveTextContent('Issuance withheld')
    choose('Signed context', 'Request index:write', 'Archive index', 'Send for verification')
    expect(status()).toHaveTextContent('authorized this record')
    expect(report).toHaveBeenLastCalledWith(true)
  })
  it('identifies signature, lifetime and peer mismatches independently', () => {
    const report = vi.fn()
    render(<DelegatedActorReconciliation report={report} />)
    choose('Trusted actor', 'Compare actor evidence', 'Index worker peer', 'Refuse actor mismatch', 'Compare actor evidence',
      'Retired delegation', 'Refuse at lifetime', 'Compare actor evidence', 'Unverified context', 'Refuse at signature', 'Compare actor evidence')
    expect(status()).toHaveTextContent('4/4 decisions explained')
    expect(report).toHaveBeenLastCalledWith(true)
  })
})

describe('Workload identity bench', () => {
  it('requires independent authenticated workload, capability and delegated subject evidence', () => {
    const report = vi.fn()
    render(<WorkloadIdentityBench report={report} />)
    choose('Connect to the resource', 'Delegated account read', 'Connect to the resource')
    expect(status()).toHaveTextContent('requires separate verified delegation')
    choose('Verified delegation', 'Connect to the resource', 'Observer', 'Connect to the resource')
    expect(status()).toHaveTextContent('lacks the operation’s permission')
    choose('Unverified peer', 'Connect to the resource')
    expect(status()).toHaveTextContent('No authenticated workload')
    expect(report).toHaveBeenLastCalledWith(true)
  })
  it('allows alternate approved scoped issuers but maintains separate peer and attestation requirements', () => {
    const report = vi.fn()
    render(<WorkloadCredentialShelf report={report} />)
    choose('Bind the contract', 'Scoped issuer grant', 'Signed service token', 'Bind the contract')
    choose('Authenticate both connection peers', 'Bind the contract')
    expect(status()).toHaveTextContent('cannot verify the required proof')
    choose('Mutual TLS', 'Bind the contract', 'Automated identity from attestation', 'Attested workload identity', 'Bind the contract')
    expect(report).toHaveBeenLastCalledWith(true)
  })
})

describe('OAuth protocol console', () => {
  const start = () => choose(
    'Browser → authorization endpoint', 'Requested scope, state and PKCE challenge', 'Dispatch protocol message',
    'Resource owner → authorization server', 'Consent decision', 'Dispatch protocol message',
  )
  it('holds an incorrectly routed artifact and stops a mismatched callback before exchange', () => {
    const report = vi.fn()
    render(<OAuthProtocolConsole report={report} />)
    choose('Console → Reports resource', 'Access token and refresh token', 'Dispatch protocol message')
    expect(status()).toHaveTextContent('Dispatch held')
    start()
    choose('Callback state matches', 'Browser → console callback', 'Authorization code and returned state', 'Dispatch protocol message')
    expect(status()).toHaveTextContent('token endpoint was not reached')
    expect(screen.getByRole('button', { name:'Restart authorization' })).toHaveFocus()
    choose('Restart authorization')
    start()
    choose('Browser → console callback', 'Authorization code and returned state', 'Dispatch protocol message',
      'Console → token endpoint', 'Authorization code and original PKCE verifier', 'Dispatch protocol message',
      'Console → Reports resource', 'Issued scoped access token', 'Dispatch protocol message')
    expect(status()).toHaveTextContent('permitted the read')
    expect(report).toHaveBeenLastCalledWith(true)
  })
  it('does not issue a grant for mismatched, expired or consumed code evidence', () => {
    const report = vi.fn()
    render(<OAuthRedemptionDocket report={report} />)
    choose('Verifier B', 'Evaluate redemption')
    expect(status()).toHaveTextContent('challenge differs')
    choose('Verifier A', 'At 30 s', 'Evaluate redemption')
    expect(status()).toHaveTextContent('code lifetime ended')
    choose('At 15 s', 'Evaluate redemption', 'Evaluate redemption')
    expect(status()).toHaveTextContent('already been redeemed')
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
