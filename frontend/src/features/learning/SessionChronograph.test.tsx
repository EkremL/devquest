import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { readRoster, SessionFailover, SessionLedger } from './SessionChronograph'

const press=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
it('keeps anonymous cookies distinct from a usable authenticated session',()=>{
  const report=vi.fn()
  render(<SessionLedger report={report}/>)
  press('Open roster')
  expect(screen.getByText('S-00')).toBeVisible()
  press('Fetch protected roster')
  expect(screen.getByRole('status')).toHaveTextContent('without authenticated context')
  press('Submit verified sign-in')
  expect(screen.getByText('S-17')).toBeVisible()
  expect(report).not.toHaveBeenCalledWith(true)
  press('Fetch protected roster')
  expect(screen.getByRole('status')).toHaveTextContent('policy permitted access')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes the first unusable instant from miss and timeout',()=>{
  expect(readRoster('B','local',479,true).verdict).toBe('Record absent')
  expect(readRoster('B','shared',479,true).verdict).toBe('Read permitted')
  expect(readRoster('B','shared',480,true).verdict).toBe('Absolute expiry')
  expect(readRoster('B','shared',480,false).verdict).toBe('Unavailable')
})

it('collects equivalent reads on both shared-store nodes and verifies independent failures',()=>{
  const report=vi.fn()
  render(<SessionFailover report={report}/>)
  press('Send to node B')
  press('Fresh shared-store fixture')
  press('Send to node A')
  press('Send to node B')
  fireEvent.change(screen.getByRole('slider',{name:'Request time'}),{target:{value:'480'}})
  expect(screen.getByRole('status')).not.toHaveTextContent('Read permitted on')
  press('Send to node B')
  expect(screen.getByRole('status')).toHaveTextContent('Absolute expiry on B at 16:00')
  expect(report).not.toHaveBeenCalledWith(true)
  press('Simulate repository timeout')
  press('Send to node B')
  expect(screen.getByRole('status')).toHaveTextContent('Unavailable on B')
  expect(report).toHaveBeenLastCalledWith(true)
})
