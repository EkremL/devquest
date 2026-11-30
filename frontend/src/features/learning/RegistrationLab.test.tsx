import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { RegistrationBinding, RegistrationRace, RegistrationWrite } from './RegistrationLab'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
const toggle=(name:string)=>fireEvent.click(screen.getByRole('checkbox',{name}))
const status=()=>within(screen.getByRole('status'))

it('rejects unowned fields and blank passwords before successful queue intake',()=>{
  const report=vi.fn()
  render(<RegistrationBinding report={report}/>)
  click('Dispatch fixture')
  expect(status().getByText(/unknown property/)).toBeVisible()
  click('Blank password')
  expect(screen.queryByRole('status')).toBeNull()
  click('Dispatch fixture')
  expect(status().getByText(/validation rejected/)).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Valid request');click('Dispatch fixture')
  expect(status().getByText(/request-received/)).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('models two pre-check successes without treating them as a uniqueness guarantee',()=>{
  const report=vi.fn()
  render(<RegistrationRace report={report}/>)
  const advance=()=>click('Advance both writers')
  advance();advance()
  expect(status().getByText('Two logical duplicates committed')).toBeVisible()
  toggle('Normalize before lookup and insert')
  expect(screen.queryByRole('status')).toBeNull()
  advance();advance()
  expect(status().getByText('One account committed')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes missing roles, partial writes and a shared rollback',()=>{
  const report=vi.fn()
  render(<RegistrationWrite report={report}/>)
  const run=()=>click('Run account write')
  toggle('Server MEMBER role exists');run()
  expect(status().getByText('Role unavailable')).toBeVisible()
  toggle('Server MEMBER role exists');run()
  expect(status().getByText('Account and membership committed')).toBeVisible()
  toggle('Membership write fails');run()
  expect(status().getByText('Partial account committed')).toBeVisible()
  toggle('Shared service transaction');run()
  expect(status().getByText('Rolled back')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})
