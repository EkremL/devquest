import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { JoinPathWorkshop, ProjectionPrism } from './IdentityJoinStudio'
import { CommitSpool, IntakeStencil, ReceiptLens } from './RegistrationPress'
import { PersistenceMembrane, SnapshotAssembly } from './UserDetailsComposer'
import { ProviderPrism, SessionCrossing } from './AuthenticationHandoff'
import { ProblemEvidenceJoin, ResponseBoundaryMap } from './ProblemResponseWorkshop'

const click = (name: RegExp | string) => fireEvent.click(screen.getByRole('button', { name }))

it('requires a redundant path and an independently surviving account', () => {
  const report = vi.fn()
  render(<JoinPathWorkshop report={report}/>)
  click(/Ren → Support/)
  click(/Iris → Support/)
  click(/Iris → Observer/)
  expect(report).toHaveBeenLastCalledWith(false)
  click(/Ren → Support/)
  expect(screen.getByRole('status')).toHaveTextContent('Ren’s path survived')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('observes the entity hitchhiker then preserves the public DTO across schema changes', () => {
  const report = vi.fn()
  render(<ProjectionPrism report={report}/>)
  click('Add recoveryRef to schema')
  expect(screen.getByRole('status')).toHaveTextContent('storage-only field')
  click('Build explicit profile')
  click(/^id/)
  click(/^displayName/)
  expect(report).toHaveBeenLastCalledWith()
  click('Remove recoveryRef from schema')
  expect(screen.getByLabelText('Response body')).not.toHaveTextContent('recoveryRef')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('feeds a strict body through rejected and accepted intake states', () => {
  const report = vi.fn()
  render(<IntakeStencil report={report}/>)
  click('Feed request')
  expect(screen.getByText(/No command reached the queue/)).toBeVisible()
  click(/Remove from envelope/)
  click('Feed request')
  expect(screen.getByText(/202 · Intake accepted/)).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('isolates speculative rows, commits the winner, then proves a role rollback', () => {
  const report = vi.fn()
  render(<CommitSpool report={report}/>)
  click('Writer A: Read canonical key')
  click('Writer B: Read canonical key')
  click('Writer B: Stage two rows')
  click('Writer A: Stage two rows')
  expect(screen.getByText('0 accounts · 0 memberships')).toBeVisible()
  click('Writer B: Commit staged pair')
  click('Writer A: Commit staged pair')
  expect(screen.getByText('Unique key refused')).toBeVisible()
  expect(screen.getByText('1 account · 1 membership')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Replay schedule')
  click('Default MEMBER present')
  click('Writer A: Read canonical key')
  click('Writer A: Stage two rows')
  click('Writer A: Commit staged pair')
  expect(screen.getByText('0 accounts · 0 memberships')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('rechecks both receipts after changing the public projection', () => {
  const report = vi.fn()
  render(<ReceiptLens report={report}/>)
  click('Expose duplicate receipt')
  expect(screen.getByText(/409 ·/)).toBeVisible()
  click('Fit bounded response')
  click('Expose duplicate receipt')
  expect(report).toHaveBeenLastCalledWith(false)
  click('Expose new-account receipt')
  expect(screen.getAllByText(/202 ·/)).toHaveLength(2)
  expect(report).toHaveBeenLastCalledWith(true)
})

it('exposes an incorrectly mapped lock flag and checks the repaired snapshot with two accounts', () => {
  const report=vi.fn()
  render(<SnapshotAssembly report={report}/>)
  click(/Canonical key/);click(/getUsername/)
  click(/Mapped grant set/);click(/getAuthorities/)
  click(/Stored locked flag/);click(/isAccountNonLocked/)
  click('Probe mapped account')
  expect(screen.getByRole('status')).toHaveTextContent('reverses')
  click(/Inverse lock predicate/);click(/isAccountNonLocked/)
  click('Probe mapped account')
  expect(screen.getByRole('status')).toHaveTextContent('locked.')
  click('Use unlocked row');click('Probe mapped account')
  expect(screen.getByRole('status')).toHaveTextContent('eligible')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('compares lazy and detached lookups and separates locked and missing records', () => {
  const report=vi.fn()
  render(<PersistenceMembrane report={report}/>)
  click('Follow the lookup')
  expect(screen.getByRole('status')).toHaveTextContent('deferred association')
  click('Fetch before close');click('Follow the lookup')
  click('Locked');click('Follow the lookup')
  expect(screen.getByRole('status')).toHaveTextContent('reject the locked account')
  click('Missing');click('Follow the lookup')
  expect(screen.getByRole('status')).toHaveTextContent('UsernameNotFoundException')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('shows different provider outcomes before emitting the same refusal receipt', () => {
  const report=vi.fn()
  render(<ProviderPrism report={report}/>)
  for(const sample of ['Matching evidence','Wrong password','Locked account']) {
    click(sample)
    click(/Advance to Submitted token/);click(/Advance to Manager decision/);click(/Advance to Public receipt/)
  }
  expect(screen.getByText('LockedException')).toBeVisible()
  expect(screen.getByText('401 · login failed')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('shows a provider success without persistence and restores only a saved accepted identity', () => {
  const report=vi.fn()
  render(<SessionCrossing report={report}/>)
  click('Send matching evidence');click('Observe next request')
  expect(screen.getByRole('status')).toHaveTextContent('missing save')
  click('Context save missing');click('Send matching evidence');click('Observe next request')
  expect(screen.getByText('Restored principal: iris')).toBeVisible()
  click('Send wrong password');click('Observe next request')
  expect(screen.getByText('Stored context: empty')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps the Basic challenge and shows where formatting and advice did not execute', () => {
  const report=vi.fn()
  render(<ResponseBoundaryMap report={report}/>)
  click('Trace with this formatter')
  expect(screen.getByText('Problem formatter not reached')).toBeVisible()
  expect(screen.getByText(/WWW-Authenticate/)).toBeVisible()
  click('AuthenticationEntryPoint');click('Trace with this formatter')
  click('Verified caller denied');click('AccessDeniedHandler');click('Trace with this formatter')
  click('Invalid request body');click('MVC advice');click('Trace with this formatter')
  click('Authorized internal duplicate');click('Trace with this formatter')
  expect(screen.getByRole('status')).toHaveTextContent('4 of 4')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('rejects a mismatched ticket and disallows authentic private fields in a public envelope', () => {
  const report=vi.fn()
  render(<ProblemEvidenceJoin report={report}/>)
  click(/AC-053D Account disabled/);click('Verify ticket and public envelope')
  expect(screen.getByRole('status')).toHaveTextContent('event ID differs')
  click(/AC-048L Account locked/);click('Verify ticket and public envelope')
  expect(screen.getByRole('status')).toHaveTextContent('Check all public lines')
  click(/Challenge header/);click(/Private reason/);click(/Stack entry/)
  click('Verify ticket and public envelope')
  click('AC-053D');click(/AC-053D Account disabled/);click('Verify ticket and public envelope')
  click('AC-066B');click(/AC-066B Credential mismatch/);click('Verify ticket and public envelope')
  expect(screen.getByRole('status')).toHaveTextContent('3 of 3')
  expect(report).toHaveBeenLastCalledWith(true)
})
