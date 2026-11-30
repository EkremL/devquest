import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { KeyPolicy, RotationTimeline, VerificationRelease } from './CryptoKeysLab'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
const toggle=(name:string)=>fireEvent.click(screen.getByRole('checkbox',{name}))
const feedback=()=>within(screen.getByRole('status'))

it('applies distinct JOSE size floors and clears stale feedback when inputs change',()=>{
  const report=vi.fn()
  render(<KeyPolicy report={report}/>)
  const run=()=>click('Check key size')
  run()
  expect(feedback().getByText('Key is below the JOSE minimum')).toBeVisible()
  toggle('Use the minimum-size fixture')
  expect(screen.queryByRole('status')).toBeNull()
  run()
  expect(feedback().getByText('Key meets the JOSE minimum')).toBeVisible()
  click('RS256 · key pair');run()
  expect(screen.getByText('2048 bits minimum')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  toggle('Use the minimum-size fixture');run()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires propagation and overlap before retiring the old verifier key',()=>{
  const report=vi.fn()
  render(<RotationTimeline report={report}/>)
  const run=()=>click('Resolve the fixture key')
  run()
  expect(feedback().getByText('No permitted verification key')).toBeVisible()
  toggle('Publish the next key and wait for cache propagation');run()
  expect(feedback().getByText('Verification key available')).toBeVisible()
  click('Old token still current');run()
  expect(feedback().getByText(/removed too early/)).toBeVisible()
  toggle('Retain old verification until expiry plus leeway');run()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Old window ended');run()
  expect(feedback().getByText('No permitted verification key')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires algorithm, key scope and claim privacy checks together',()=>{
  const report=vi.fn()
  render(<VerificationRelease report={report}/>)
  toggle('Pin the configured algorithm and key type');toggle('Limit key lookup to the configured issuer')
  click('Verify key policy release')
  expect(report).toHaveBeenLastCalledWith(false)
  expect(feedback().getByText('Key policy release blocked')).toBeVisible()
  toggle('Keep sensitive data on the server');click('Verify key policy release')
  expect(report).toHaveBeenLastCalledWith(true)
})
