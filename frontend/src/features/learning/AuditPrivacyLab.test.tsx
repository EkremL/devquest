import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { AuditCommitTrace, AuditEventLedger, AuditIncidentReview, AuditRetentionBoard, AuditSafeFields } from './AuditPrivacyLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const toggle = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }))
const status = () => screen.getByRole('status')

it('distinguishes authentication outcomes from an authenticated authorization denial', () => {
  const report = vi.fn()
  render(<AuditEventLedger report={report}/>)
  for (const [fixture, code] of [['Credentials accepted','AUTHENTICATION_SUCCEEDED'],['Credentials rejected','AUTHENTICATION_FAILED'],['Authenticated action denied','AUTHORIZATION_DENIED']]) {
    click(fixture)
    expect(screen.queryByRole('status')).toBeNull()
    click('Inspect security event')
    expect(screen.getByText(code)).toBeVisible()
  }
  expect(report).toHaveBeenLastCalledWith(true)
})

it('only stages a successful committed outcome on both mutation paths', () => {
  const report = vi.fn()
  render(<AuditCommitTrace report={report}/>)
  const trace = () => { click('Advance audit transaction'); click('Advance audit transaction') }
  for (const label of ['Refresh rotation','Administrator revocation']) {
    click(label)
    trace()
    expect(status()).toHaveTextContent('Committed event available to deliver')
    toggle('Model a rollback before commit')
    expect(screen.queryByRole('status')).toBeNull()
    trace()
    expect(status()).toHaveTextContent('Committed success event withheld')
    expect(screen.getByText('No committed outcome to deliver')).toBeVisible()
    toggle('Model a rollback before commit')
  }
  expect(report.mock.calls).toContainEqual([true])
})

it('never projects secrets and only accepts the minimal selection', () => {
  const report = vi.fn()
  render(<AuditSafeFields report={report}/>)
  toggle('Stable event type'); toggle('Opaque request ID'); toggle('Scoped resource reference'); toggle('Complete token')
  click('Verify event schema')
  expect(status()).toHaveTextContent('needs revision')
  expect(screen.getByLabelText('Projected fixture fields')).not.toHaveTextContent('token')
  toggle('Complete token')
  click('Verify event schema')
  expect(status()).toHaveTextContent('Minimal schema verified')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('retains until the cutoff and preserves records under an approved hold', () => {
  const report = vi.fn()
  render(<AuditRetentionBoard report={report}/>)
  click('Evaluate retention policy')
  expect(status()).toHaveTextContent('Retain protected evidence')
  click('Day 30'); click('Evaluate retention policy')
  expect(status()).toHaveTextContent('window ended')
  click('Day 31'); toggle('Approved investigation hold'); click('Evaluate retention policy')
  expect(status()).toHaveTextContent('takes priority')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('matches independent audit and diagnostic streams using the event purpose', () => {
  const report = vi.fn()
  render(<AuditIncidentReview report={report}/>)
  click('Correlate incident evidence')
  expect(status()).toHaveTextContent('Review evidence source')
  click('Restricted audit ledger'); click('Correlate incident evidence')
  expect(status()).toHaveTextContent('SESSION_REVOKED')
  click('Slow report rendering'); click('Restricted debug stream'); click('Correlate incident evidence')
  expect(status()).toHaveTextContent('RENDER_TIMEOUT')
  expect(report).toHaveBeenLastCalledWith(true)
})
