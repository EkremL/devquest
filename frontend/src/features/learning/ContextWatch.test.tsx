import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { AuthenticationWatch, WorkerScopeRehearsal } from './ContextWatch'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

describe('SecurityContext snapshots and worker probes', () => {
  it('requires the trusted result fields and records all three boundaries', () => {
    const report = vi.fn()
    render(<AuthenticationWatch report={report}/>)
    click('Capture this snapshot')
    click('After verification, pending')
    expect(screen.getByRole('button', { name:'Capture this snapshot' })).toBeDisabled()
    for (const field of ['Principal', 'Credentials', 'Authorities', 'Trust flag']) click(field)
    expect(screen.getByText('null (erased)')).toBeVisible()
    click('Capture this snapshot')
    click('After request exit, pending')
    expect(screen.getByText('No Authentication in holder')).toBeVisible()
    click('Capture this snapshot')
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('separates a throwing task with cleanup from an unscoped assignment', () => {
    const report = vi.fn()
    render(<WorkerScopeRehearsal report={report}/>)
    for (const policy of ['Unscoped assignment', 'Scoped task throws', 'Plain worker task', 'Scoped report task']) {
      click(policy)
      click('Dispatch report task')
      if(policy==='Scoped task throws') expect(screen.getByText('Delegate threw')).toBeVisible()
      click('Probe reused worker')
      if(policy==='Unscoped assignment') expect(screen.getByRole('status')).toHaveTextContent('without establishing a cleanup boundary')
      if(policy==='Scoped task throws') expect(screen.getByRole('status')).toHaveTextContent('restored in finally')
    }
    expect(report).toHaveBeenLastCalledWith(true)
    click('Replay this dispatch')
    expect(screen.getByText('Awaiting probe')).toBeVisible()
  })
})
