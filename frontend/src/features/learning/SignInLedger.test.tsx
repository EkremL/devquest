import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { LoginContinuityLedger, LoginReceiptBuilder } from './SignInLedger'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))

it('requires independent manager evidence for both minimal receipts',()=>{
  const report=vi.fn()
  render(<LoginReceiptBuilder report={report}/>)
  click('Create request token')
  expect(screen.getByText(/UsernamePasswordAuthenticationToken · unverified/)).toBeVisible()
  click('Ask authentication manager')
  click('Issue bounded receipt')
  expect(screen.getByText('{"status":"accepted"}')).toBeVisible()
  click('Rejected proof')
  expect(screen.queryByText('{"status":"accepted"}')).toBeNull()
  click('Create request token')
  click('Ask authentication manager')
  click('Issue bounded receipt')
  expect(screen.getByText('{"code":"login_failed"}')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('treats follow-up identity as evidence independent of successful verification',()=>{
  const report=vi.fn()
  render(<LoginContinuityLedger report={report}/>)
  click('Send verified proof')
  expect(screen.getByText('Authentication accepted')).toBeVisible()
  click('Open protected follow-up')
  expect(screen.getByText(/Anonymous · protected route challenged/)).toBeVisible()
  click('Wire explicit context save')
  click('Send verified proof')
  click('Open protected follow-up')
  expect(screen.getByText(/Restored iris/)).toBeVisible()
  click('Send rejected proof')
  click('Open protected follow-up')
  expect(screen.getByText('No authenticated context to save')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})
