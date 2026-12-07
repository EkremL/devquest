import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { InspectJwtToken, JwtVerificationBench } from './JwtTokenBench'

const press=(name:string|RegExp)=>fireEvent.click(screen.getByRole('button',{name}))
const status=()=>screen.getByRole('status')

it('keeps modified claims readable while withholding their integrity',()=>{
  const report=vi.fn()
  render(<InspectJwtToken report={report}/>)
  press('Header')
  press('Signature')
  press('Payload')
  press('Check fixture integrity')
  expect(status()).toHaveTextContent('Integrity accepted')
  press('Change audience to inventory')
  expect(screen.getByText(/"aud": "inventory"/)).toBeVisible()
  expect(status()).not.toHaveTextContent('Integrity accepted')
  press('Check fixture integrity')
  expect(status()).toHaveTextContent('Integrity rejected')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('stops a token at audience and accepts the same fixture at its own receiver',()=>{
  const report=vi.fn()
  render(<JwtVerificationBench report={report}/>)
  press('Valid token for Inventory')
  for(let i=0;i<4;i++)press('Advance verification')
  expect(status()).toHaveTextContent('Reject the unintended recipient')
  press('Inventory verifier')
  for(let i=0;i<6;i++)press('Advance verification')
  expect(status()).toHaveTextContent('still needs its own authorization')
  expect(status()).toHaveTextContent('Inventory contrast confirmed')
  expect(report).not.toHaveBeenCalledWith(true)
})
