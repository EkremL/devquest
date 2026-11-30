import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { PasswordRollout, UpgradeTrace, VerifierInspector, WorkBudget } from './PasswordStorageLab'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))

it('derives both salt comparisons and clears earlier results when the input changes',()=>{
  const report=vi.fn()
  render(<VerifierInspector report={report}/>)
  click('Derive both records')
  expect(screen.getByText('Identical verifier records')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Independent salts')
  expect(screen.queryByRole('status')).toBeNull()
  click('Derive both records')
  expect(screen.getByText('Independent verifier records')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('treats exactly 128 MiB as within budget and shows oversubscription',()=>{
  const report=vi.fn()
  render(<WorkBudget report={report}/>)
  click('Check capacity')
  click('PBKDF2')
  click('Check capacity')
  click('Argon2id')
  click('Check capacity')
  expect(screen.getByText('Within the modeled budget')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  fireEvent.change(screen.getByRole('slider'),{target:{value:'5'}})
  expect(screen.queryByText('Within the modeled budget')).toBeNull()
  click('Check capacity')
  expect(screen.getByText('Capacity budget exceeded')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps the reset after a successful legacy match and skips writes on mismatch',()=>{
  const report=vi.fn()
  render(<UpgradeTrace report={report}/>)
  const advance=()=>{ for(let i=0;i<3;i++) click('Advance verification') }
  advance()
  expect(within(screen.getByRole('status')).getByText('Conditional upgrade committed')).toBeVisible()
  click('Wrong fixture')
  advance()
  expect(within(screen.getByRole('status')).getByText('No write')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Matching fixture')
  fireEvent.click(screen.getByRole('checkbox',{name:'Reset wins before the upgrade write'}))
  advance()
  expect(within(screen.getByRole('status')).getByText('Reset record preserved')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('accepts the rollout only when the input, policy and migration checks all pass',()=>{
  const report=vi.fn()
  render(<PasswordRollout report={report}/>)
  click('Run rollout checks')
  expect(screen.getByText('Rollout blocked')).toBeVisible()
  fireEvent.change(screen.getByLabelText('New verifier input'),{target:{value:'full'}})
  fireEvent.change(screen.getByLabelText('Acceptance policy'),{target:{value:'length'}})
  click('Run rollout checks')
  expect(report).toHaveBeenLastCalledWith(false)
  fireEvent.change(screen.getByLabelText('Migration strategy'),{target:{value:'verified'}})
  click('Run rollout checks')
  expect(screen.getByText('Password rollout verified')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})
