import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DecoderTrace, ValidationTriage, ValidationWindow } from './AccessValidationLab'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
const feedback=()=>within(screen.getByRole('status'))

it('does not evaluate claims after malformed input or failed integrity',()=>{
  const report=vi.fn()
  render(<DecoderTrace report={report}/>)
  click('Malformed sample');click('Advance decoder')
  expect(feedback().getByText('Rejected before verification')).toBeVisible()
  expect(screen.getAllByText('Skipped')).toHaveLength(2)
  click('Integrity check fails')
  expect(screen.queryByRole('status')).toBeNull()
  click('Advance decoder');click('Advance decoder')
  expect(feedback().getByText('Rejected before claims policy')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Verified sample');click('Advance decoder');click('Advance decoder');click('Advance decoder')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('accepts the exact lower bound and rejects the exact upper bound',()=>{
  const report=vi.fn()
  render(<ValidationWindow report={report}/>)
  const run=()=>click('Evaluate timestamp claims')
  run()
  expect(feedback().getByText('Timestamp checks fail')).toBeVisible()
  click('At nbf');run()
  expect(feedback().getByText('Timestamp checks pass')).toBeVisible()
  click('At exp');run()
  expect(feedback().getByText('Timestamp checks fail')).toBeVisible()
  click('Before nbf')
  fireEvent.click(screen.getByRole('checkbox',{name:'Include optional not-before claim'}))
  run()
  expect(feedback().getByText('Timestamp checks pass')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps a uniform bearer rejection and separate restricted diagnostics',()=>{
  const report=vi.fn()
  render(<ValidationTriage report={report}/>)
  click('Inspect public rejection')
  expect(feedback().getByText('Public response reveals internals')).toBeVisible()
  fireEvent.click(screen.getByRole('checkbox',{name:'Use the generic invalid-token challenge'}))
  const wire=[]
  for(const fixture of ['Malformed structure','Invalid signature','Expired credential']){
    click(fixture);click('Inspect public rejection')
    wire.push(screen.getByLabelText('Bearer response preview').textContent)
  }
  expect(new Set(wire).size).toBe(1)
  expect(wire[0]).toContain('WWW-Authenticate')
  expect(screen.getByLabelText('Restricted validation event')).toHaveTextContent('EXPIRY_REJECTED')
  expect(report).toHaveBeenLastCalledWith(true)
})
