import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { BearerCarrier, BearerCleanup, BearerProof } from './BearerFlowLab'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
const toggle=(name:string)=>fireEvent.click(screen.getByRole('checkbox',{name}))
const result=()=>within(screen.getByRole('status'))

it('distinguishes missing, wrong scheme and empty evidence from a usable carrier',()=>{
  const report=vi.fn()
  render(<BearerCarrier report={report}/>)
  click('Resolve bearer carrier')
  expect(result().getByText('Send to credential verification')).toBeVisible()
  click('Missing header')
  expect(screen.queryByRole('status')).toBeNull()
  click('Resolve bearer carrier')
  expect(result().getByText('No bearer evidence')).toBeVisible()
  click('Different scheme');click('Resolve bearer carrier')
  expect(report).toHaveBeenLastCalledWith(false)
  click('Empty bearer value');click('Resolve bearer carrier')
  expect(result().getByText('Malformed bearer presentation')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('stops before creating identity on verification failure',()=>{
  render(<BearerProof report={vi.fn()}/>)
  toggle('Fixture passes configured verification')
  click('Advance evidence flow');click('Advance evidence flow')
  expect(result().getByText('No authenticated identity created')).toBeVisible()
  expect(screen.getByText('Skipped')).toBeVisible()
  expect(screen.getByRole('button',{name:'Advance evidence flow'})).toBeDisabled()
})

it('requires isolation on both normal and exceptional exits',()=>{
  const report=vi.fn()
  render(<BearerCleanup report={report}/>)
  toggle('Downstream handler throws');click('Probe thread reuse')
  expect(result().getByText('Request isolation failed')).toBeVisible()
  toggle('Clear the context on all exits');click('Probe thread reuse')
  expect(result().getByText('Request isolation preserved')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  toggle('Downstream handler throws');click('Probe thread reuse')
  expect(report).toHaveBeenLastCalledWith(true)
})
