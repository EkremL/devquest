import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { FilterUnwind, ObserverPlacement, resolveObservation } from './ServletUnwind'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
it('returns through entered frames after an early response and skips MVC',()=>{
  const report=vi.fn()
  render(<FilterUnwind report={report}/>)
  click('Stop at security')
  expect(screen.getByText('Servlet call stack · Security short circuit')).toBeVisible()
  for(let i=0;i<8;i++)click('Step stack')
  expect(screen.getByText('DispatcherServlet').closest('tr')).toHaveTextContent('Skipped')
  expect(screen.getByText('Container observation').closest('tr')).toHaveTextContent('#8 Returned')
  expect(report).not.toHaveBeenCalledWith(true)
  click('Delegate to MVC')
  expect(screen.getByText('Servlet call stack · Delegates to MVC')).toBeVisible()
  for(let i=0;i<10;i++)click('Step stack')
  expect(screen.getByText('DispatcherServlet').closest('tr')).toHaveTextContent('#6 Returned')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes a shadowed chain, a premature observer and an unmatched route',()=>{
  expect(resolveObservation('/health','export',false,'after').chain).toBe('None')
  const report=vi.fn()
  render(<ObserverPlacement report={report}/>)
  click('Probe /exports/march')
  expect(screen.getByRole('status')).toHaveTextContent('Selected chain: Broad')
  click('Move Exports first')
  click('Probe /exports/march')
  expect(screen.getByRole('status')).toHaveTextContent('Marker not yet available')
  click('Move observer after producer')
  click('Probe /exports/march')
  expect(screen.getByRole('status')).toHaveTextContent('Marker present')
  click('Disable Broad fixture')
  click('Probe /health')
  expect(report).toHaveBeenLastCalledWith(true)
})
