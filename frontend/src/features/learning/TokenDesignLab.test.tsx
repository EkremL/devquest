import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { RevocationTrace, TokenClock, TokenPurpose } from './TokenDesignLab'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
const toggle=(name:string)=>fireEvent.click(screen.getByRole('checkbox',{name}))
const feedback=()=>within(screen.getByRole('status'))

it('requires the intended purpose, audience and issuer under the same acceptance contract',()=>{
  const report=vi.fn()
  render(<TokenPurpose report={report}/>)
  click('Apply support API policy')
  expect(feedback().getByText('Purpose and recipient match')).toBeVisible()
  click('Dashboard sign-in')
  expect(screen.queryByRole('status')).toBeNull()
  click('Apply support API policy')
  expect(feedback().getByText('Wrong token purpose')).toBeVisible()
  click('Billing access');click('Apply support API policy')
  expect(feedback().getByText('Wrong audience')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Unconfigured issuer');click('Apply support API policy')
  expect(feedback().getByText('Issuer outside the trust policy')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('handles the exact not-before and expiration boundaries with an explicit leeway policy',()=>{
  const report=vi.fn()
  render(<TokenClock report={report}/>)
  const run=()=>click('Check token time')
  run()
  expect(feedback().getByText('Time policy rejects')).toBeVisible()
  click('At nbf');run()
  expect(feedback().getByText('Time policy accepts')).toBeVisible()
  click('At exp');run()
  expect(feedback().getByText('Time policy rejects')).toBeVisible()
  toggle('Allow five seconds of clock disagreement');run()
  expect(feedback().getByText('Time policy accepts')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  click('At exp + 5');run()
  expect(feedback().getByText('Time policy rejects')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires a verifier to observe access-token revocation state',()=>{
  const report=vi.fn()
  render(<RevocationTrace report={report}/>)
  click('Check verifier decision')
  toggle('Log out and mark this access token revoked in central state');click('Check verifier decision')
  expect(feedback().getByText('Verifier accepts the current token')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  toggle('Consult central access-token state');click('Check verifier decision')
  expect(feedback().getByText('Revocation state rejected the token')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})
