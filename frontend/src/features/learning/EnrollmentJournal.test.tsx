import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { IntakeEnvelope, RegistrationCommitJournal } from './EnrollmentJournal'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))

it('rejects a client-owned role before accepting the protected intake envelope',()=>{
  const report=vi.fn()
  render(<IntakeEnvelope report={report}/>)
  click('Check and hand off envelope')
  expect(screen.getByText('400 · invalid-request')).toBeVisible()
  click('Remove client role')
  expect(screen.queryByText('400 · invalid-request')).toBeNull()
  click('Check and hand off envelope')
  expect(screen.getByText(/202 ·/)).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires both prechecks plus a committed pair, private duplicate, and rollback evidence',()=>{
  const report=vi.fn()
  render(<RegistrationCommitJournal report={report}/>)
  expect(screen.getByText('iris@example.test',{selector:'.ej-key code'})).toBeVisible()
  for(const control of ['Precheck A','Precheck B','Stage A','Stage B','Commit B','Commit A']) click(control)
  expect(screen.getByText('Account + MEMBER committed')).toBeVisible()
  expect(screen.getByText('Unique key rejected')).toBeVisible()
  click('Compare both public receipts')
  expect(screen.getByText(/409 ·/)).toBeVisible()
  click('Apply uniform intake receipt')
  click('Compare both public receipts')
  expect(report).toHaveBeenLastCalledWith(false)
  click('Fault-probe missing MEMBER')
  expect(screen.getByText(/account rolled back/)).toBeVisible()
  click('Compare both public receipts')
  expect(screen.getAllByText(/202 ·/)).toHaveLength(2)
  expect(report).toHaveBeenLastCalledWith(true)
})
