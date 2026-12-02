import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConfigurationRegression, RequestPolicyRepair, VerifiedContextRepair } from './ConfigurationRepairLab'

describe('configuration repair workbench', () => {
  it('keeps denials while repairing the allowed case and requiring an explicit fallback', () => {
    const report = vi.fn()
    render(<RequestPolicyRepair report={report}/>)
    const run = screen.getByRole('button', {name:'Run policy fixtures'})
    fireEvent.click(run)
    expect(screen.getByRole('row', {name:'Reviewer · report 200 403'})).toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', {name:'Put report rule before the API-wide deny'}))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('checkbox', {name:'Map reviewers to ROLE_REVIEWER'}))
    fireEvent.click(run)
    expect(screen.getByRole('row', {name:'Reviewer · report 200 200'})).toBeInTheDocument()
    expect(report).toHaveBeenLastCalledWith(false)
    fireEvent.click(screen.getByRole('checkbox', {name:'Declare an explicit deny fallback'}))
    fireEvent.click(run)
    expect(screen.getByRole('row', {name:'Unmapped route · signed in 403 403'})).toBeInTheDocument()
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('requires correct placement and tests accepted, absent and rejected evidence', () => {
    const report = vi.fn()
    render(<VerifiedContextRepair report={report}/>)
    const run = screen.getByRole('button', {name:'Run context trace'})
    fireEvent.click(screen.getByRole('button', {name:'Verification accepted'}))
    fireEvent.click(run)
    expect(screen.getByRole('status')).toHaveTextContent('Context handoff failed')
    for (const name of ['Finish authentication before authorization','Publish only verified identity in the context']) {
      fireEvent.click(screen.getByRole('checkbox', {name}))
    }
    fireEvent.click(run)
    expect(screen.getByRole('status')).toHaveTextContent('Verified context consumed')
    expect(report).toHaveBeenLastCalledWith(false)
    for (const name of ['No verified identity','Verification rejected']) {
      fireEvent.click(screen.getByRole('button', {name}))
      fireEvent.click(run)
      expect(screen.getByRole('status')).toHaveTextContent('No authenticated identity granted')
    }
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('blocks release despite a working allowed request until the negative contracts pass', () => {
    const report = vi.fn()
    render(<ConfigurationRegression report={report}/>)
    const run = screen.getByRole('button', {name:'Run release regression'})
    fireEvent.click(run)
    expect(screen.getByRole('row', {name:'Authorized reviewer 200 200'})).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Do not ship')
    for (const control of screen.getAllByRole('checkbox')) fireEvent.click(control)
    fireEvent.click(run)
    expect(screen.getByRole('status')).toHaveTextContent('Release regression passed')
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
