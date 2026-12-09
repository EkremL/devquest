import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DeliveryReconstruction, RenewalTransactionTheater, renewalEvidence, stepRenewal } from './RenewalTransactionTheater'

const press=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
const status=(message:string)=>expect(screen.getByRole('status')).toHaveTextContent(message)

it('allows delivery only after paired state changes become durable',()=>{
  expect(stepRenewal('staged','deliver')).toBe('staged')
  expect(renewalEvidence(stepRenewal('staged','interrupt'))).toEqual({
    committed:false,predecessorEligible:true,clientReceived:false,
  })
  expect(renewalEvidence(stepRenewal('committed','interrupt'))).toEqual({
    committed:true,predecessorEligible:false,clientReceived:false,
  })
  expect(renewalEvidence(stepRenewal('committed','deliver')).clientReceived).toBe(true)
})

it('requires three distinct observed outcomes and preserves their distinction across rehearsal',()=>{
  const report=vi.fn()
  render(<RenewalTransactionTheater report={report}/>)
  const stage=()=>{press('Check issuer eligibility');press('Stage replacement pair')}
  stage();press('Interrupt delivery');status('predecessor remains eligible')
  press('Rehearse a new attempt');stage();press('Commit both row changes');press('Interrupt delivery')
  status('predecessor stays retired')
  expect(report).toHaveBeenLastCalledWith(false)
  press('Rehearse a new attempt');stage();press('Commit both row changes');press('Deliver success receipt')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('does not let a receipt-only conclusion count as recovered evidence',()=>{
  const report=vi.fn()
  render(<DeliveryReconstruction report={report}/>)
  press('Retirement did not commit');status('Inspect the issuer rows')
  press('Inspect issuer rows');press('Retirement did not commit')
  press('Trace B');press('Inspect issuer rows');press('Retirement committed')
  press('Trace C');press('Retirement committed')
  expect(report).toHaveBeenLastCalledWith(false)
  press('Inspect issuer rows');press('Retirement committed')
  expect(report).toHaveBeenLastCalledWith(true)
})
