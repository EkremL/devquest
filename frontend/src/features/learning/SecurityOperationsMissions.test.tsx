import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { IntentProofDesk } from './IntentProofDesk'
import { CredentialCompartments } from './CredentialCompartments'
import { StoredDataCutaway } from './DataBoundaryTable'
import { AuditCommitBoard } from './AuditEvidenceBoard'
import { EnforcementCrossSection } from './EnforcementCrossSection'

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const feedback = (text: string) => expect(screen.getByRole('status')).toHaveTextContent(text)

it('separates renewed session credentials from a previous request proof', () => {
  const report = vi.fn()
  render(<IntentProofDesk report={report}/>)
  click('Compare with expected proof')
  feedback('current session does not accept this proof')
  click('Proof B')
  click('Compare with expected proof')
  click('Tab after sign-in')
  click('Compare with expected proof')
  feedback('current session does not accept this proof')
  expect(report).not.toHaveBeenLastCalledWith(true)
  click('Proof C')
  click('Compare with expected proof')
  feedback('submitted proof belongs to the current session')
  click('Cookie-free native client')
  click('Compare with expected proof')
  feedback('bearer authorization is a separate check')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps HttpOnly script visibility separate from eligible browser delivery', () => {
  render(<CredentialCompartments report={vi.fn()}/>)
  click('HttpOnly cookie')
  click('Inspect script access')
  feedback('browser withholds the HttpOnly value')
  click('Inspect request delivery')
  feedback('Browser attaches eligible cookie')
  click('sessionStorage')
  click('New isolated tab')
  click('Inspect script access')
  feedback('no retained value')
  click('localStorage')
  click('Inspect script access')
  feedback('Same-origin script can read')
})

it('renders the fixed note as data and holds a consumer with the wrong control', () => {
  const { container } = render(<StoredDataCutaway report={vi.fn()}/>)
  expect(screen.getByText('Review <draft> & check totals')).toBeInTheDocument()
  expect(container.querySelector('draft')).toBeNull()
  click('Text node')
  click('Check consumer boundary')
  feedback('belongs to another boundary')
  click('JSON response encoder')
  click('Check consumer boundary')
  feedback('JSON string preserves the literal value')
})

it('preserves the difference between staged, aborted, committed and published audit evidence', () => {
  const report = vi.fn()
  render(<AuditCommitBoard report={report}/>)
  click('Stage membership change')
  click('Inspect current evidence')
  feedback('visible only to its transaction')
  click('Roll back change')
  click('Inspect current evidence')
  feedback('No success audit record survived rollback')
  expect(screen.getByRole('button', { name: 'Deliver committed event' })).toBeDisabled()
  click('Start new attempt')
  click('Stage membership change')
  click('Commit change and audit intent')
  click('Inspect current evidence')
  feedback('reader waits for delivery')
  click('Deliver committed event')
  click('Inspect current evidence')
  feedback('One committed success is available')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('stops subsequent layers when the authoritative membership check refuses', () => {
  render(<EnforcementCrossSection report={vi.fn()}/>)
  click('Stale roster · removed member')
  click('Use current membership in the service')
  click('Advance one layer')
  click('Advance one layer')
  feedback('Current membership denies write. No write committed.')
  const list=screen.getByRole('list')
  expect(within(list).getByText('Skipped')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Advance one layer' })).toBeDisabled()
})
