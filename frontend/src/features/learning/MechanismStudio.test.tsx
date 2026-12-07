import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { MechanismDecisionStudio, MechanismCutover, probeMigration } from './MechanismStudio'

const click=(name:string|RegExp)=>fireEvent.click(screen.getByRole('button',{name}))
it('requires recommendations for all three explicit client constraints',()=>{
  const report=vi.fn()
  render(<MechanismDecisionStudio report={report}/>)
  click('JWT access')
  expect(screen.getByRole('status')).toHaveTextContent('requirement unmet')
  click('Shared session')
  click(/^Internal worker/)
  click('Mutual TLS')
  expect(report).not.toHaveBeenCalledWith(true)
  click(/^Partner reports/)
  click('Opaque access')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('restores the legacy route without restoring the withdrawn grant',()=>{
  expect(probeMigration('dual','legacy',false)).toContain('active · permitted')
  expect(probeMigration('cutover','legacy',false)).toContain('route closed')
  expect(probeMigration('rollback','legacy',true)).toContain('inactive · refused')
  const report=vi.fn()
  render(<MechanismCutover report={report}/>)
  const partner='Partner with opaque credential', worker='Managed worker with client certificate'
  for(const name of [partner,worker,'Staff portal with active session',/^02 · Cutover/,partner,worker,'Withdraw legacy partner grant',/^03 · Rollback/,partner,worker]) click(name)
  expect(screen.getByRole('status')).toHaveTextContent('7 of 7 release checks')
  expect(report).toHaveBeenLastCalledWith(true)
})
