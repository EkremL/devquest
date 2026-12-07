import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { CredentialRoutes, WithdrawalContract, evaluateWithdrawal } from './CredentialJourneys'

const press=(name:string|RegExp)=>fireEvent.click(screen.getByRole('button',{name}))
it('distinguishes the refresh recipient from both access verification mechanisms',()=>{
  const report=vi.fn()
  render(<CredentialRoutes report={report}/>)
  press('Send to Report API')
  expect(screen.getByRole('status')).toHaveTextContent('configured issuer')
  press(/^Self-contained access/)
  press('Send to Report API')
  expect(screen.getByRole('status')).toHaveTextContent('configured keys')
  press('Refresh credential')
  press('Send to Report API')
  expect(screen.getByRole('status')).toHaveTextContent('API refuses')
  expect(report).not.toHaveBeenCalledWith(true)
  press('Send to Token issuer')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps a fresh denial distinct from an unavailable result and stale admission',()=>{
  expect(evaluateWithdrawal('offline','withdrawn').decision).toBe('Allowed')
  expect(evaluateWithdrawal('cached','withdrawn').decision).toBe('Allowed')
  expect(evaluateWithdrawal('live','withdrawn').decision).toBe('Denied')
  expect(evaluateWithdrawal('live','timeout').decision).toBe('Unavailable')
  expect(evaluateWithdrawal('cached','expired').decision).toBe('Denied')
  const report=vi.fn()
  render(<WithdrawalContract report={report}/>)
  press(/^02:00/)
  expect(screen.getByRole('status')).toHaveTextContent('Local checks still pass')
  press('Fresh authority check')
  expect(screen.getByRole('status')).not.toHaveTextContent('Local checks still pass')
  for(const time of [/^00:00/,/^02:00/,/^02:30/,/^05:00/]) press(time)
  expect(report).toHaveBeenLastCalledWith(true)
})
