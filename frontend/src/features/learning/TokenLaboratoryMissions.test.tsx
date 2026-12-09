import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { TokenDestinationAtlas } from './TokenDesignStudio'
import { CompactInputPress, IssuanceProvenance } from './TokenIssuancePress'
import { DispatchContactSheet } from './FilterDispatchScope'
import { ClaimsConverterGears } from './ResourceServerBench'
import { ContinuityClockBench, RequestScopeTimeline } from './StatelessContinuityBoard'

function press(name: string | RegExp) {
  fireEvent.click(screen.getByRole('button', {name}))
}

function status(message: string) {
  expect(screen.getByRole('status')).toHaveTextContent(message)
}

it('requires independent correct recipients and rejected audience and purpose controls', () => {
  const report = vi.fn()
  render(<TokenDestinationAtlas report={report}/>)
  press(/^audit-api/); status('audience does not contain')
  press(/^support-api/); status('Audience and purpose satisfy')
  press('Audit access'); press(/^audit-api/)
  expect(report).toHaveBeenLastCalledWith(false)
  press('Renewal proof'); press(/^support-api/)
  status('Renewal belongs at the issuer')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('completes issuer provenance only after refusing the untrusted source and verifying a minimal receipt', () => {
  const report = vi.fn()
  render(<IssuanceProvenance report={report}/>)
  press('Check issuance contract'); status('Issuance refused')
  press('body.overrideSubject'); press('body.requestedAudience'); press('body.requestedScopes')
  press('Check issuance contract')
  expect(report).toHaveBeenLastCalledWith(false)
  press('Response includes account record'); press('Check issuance contract')
  expect(screen.getByLabelText('Bounded example response')).toHaveTextContent('"expires_in": 60')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('isolates the UTF-8 edit and formatting edit and keeps their inspections navigable', () => {
  const report = vi.fn()
  render(<CompactInputPress report={report}/>)
  press('Pin original input')
  press('ASCII subject')
  expect(screen.getByText(/Subject byte offset 5/)).toHaveTextContent('c3 a9')
  press('Character 7: 2')
  expect(screen.getByText(/Subject byte offset 7/)).toHaveTextContent('32')
  press('Compare with pinned bytes')
  expect(report).toHaveBeenLastCalledWith(false)
  press('Unicode subject'); press('Compact JSON'); press('Compare with pinned bytes')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes an ASYNC hook skip from a missing mapping and an opted-in call', () => {
  const report = vi.fn()
  render(<DispatchContactSheet report={report}/>)
  press('Later ASYNC'); status('default hook skips')
  press('Default ASYNC hook'); press('Later ASYNC'); status('runs the opted-in body')
  press('ASYNC mapped by container'); press('Later ASYNC'); status('prevents entry')
  press('Nested REQUEST'); press('Separate ERROR'); press('GET /health')
  expect(report).toHaveBeenLastCalledWith(false)
  press('POST /health'); status('near-miss method')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps verified credential state separate from vocabulary and exact route authority', () => {
  const report = vi.fn()
  render(<ClaimsConverterGears report={report}/>)
  press('Evaluate this grant'); status('Protected route reached')
  press('scope + SCOPE_'); press('Evaluate this grant'); status('403')
  expect(report).toHaveBeenLastCalledWith(false)
  press('Require SCOPE_ authority'); press('Evaluate this grant')
  status('Protected route reached')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('clears the holder before loading a session or separately verifying the next request', () => {
  const report = vi.fn()
  render(<RequestScopeTimeline report={report}/>)
  const trace = () => {
    press('Run first request'); press('Exit first request')
    status('holder is empty')
    press('Run second request')
  }
  trace(); status('No identity')
  press('Request 2 has no bearer'); trace(); status('Bearer verified')
  press('STATELESS fixture'); press('Bearer attached to request 2'); trace()
  status('Session context loaded')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('checks retained access and cache expiry independently of renewal cancellation', () => {
  const report = vi.fn()
  render(<ContinuityClockBench report={report}/>)
  const time = (value: number) => fireEvent.change(screen.getByRole('slider'), {target: {value}})
  const probe = () => press('Probe retained access')
  press('Log out and cancel renewal'); probe(); status('200')
  press('Cached eligibility'); time(3); probe(); status('200')
  time(4); probe(); status('issuer logout marker')
  press('Eligibility service online'); probe(); status('503')
  expect(report).toHaveBeenLastCalledWith(false)
  time(8); probe(); status('401')
  expect(report).toHaveBeenLastCalledWith(true)
})
