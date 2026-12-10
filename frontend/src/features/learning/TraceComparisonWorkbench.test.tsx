import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ObserverPlacementBench, TraceComparisonWorkbench, firstDifference } from './TraceComparisonWorkbench'

it('identifies the first changed observation independently of the last frame', () => {
  expect(firstDifference(['chain', 'proof', 'identity'], ['chain', 'refused', 'skipped'])).toBe(1)
  expect(firstDifference(['chain', 'proof'], ['chain', 'proof'])).toBe(-1)
})

it('does not count the final row when request integrity diverged earlier', () => {
  const report = vi.fn()
  render(<TraceComparisonWorkbench report={report}/>)
  const frames = within(screen.getByRole('list', { name: 'Recorded frames in execution order' }))
  const pin=()=>fireEvent.click(screen.getByRole('button',{name:'Pin this divergence'}))
  fireEvent.click(frames.getByRole('button',{name:/Handler/}))
  pin()
  expect(screen.getByRole('status')).toHaveTextContent('An earlier frame already diverged')
  expect(report).not.toHaveBeenLastCalledWith(true)
  fireEvent.click(frames.getByRole('button',{name:/Request integrity/}))
  pin()
  expect(screen.getByRole('status')).toHaveTextContent('Request integrity first diverged')
})

it('distinguishes the observer missing a denial from an earlier integrity refusal', () => {
  render(<ObserverPlacementBench report={vi.fn()}/>)
  const press=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
  press('After authorization')
  press('Missing authority')
  expect(screen.getByRole('status')).toHaveTextContent('Authorization denied before control reached the observer')
  press('Missing request proof')
  expect(screen.getByRole('status')).toHaveTextContent('The integrity filter stopped first')
})
