import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MachineRotationBench, MutualPeerInspector, WorkloadBoundaryBench } from './MachineTrustLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', {name}))

describe('machine identity workbenches', () => {
  it('does not substitute authenticated service identity for user delegation', () => {
    const report = vi.fn()
    render(<WorkloadBoundaryBench report={report}/>)
    for (const [fixture,steps,result] of [
      ['Scheduled report refresh',4,'Service-owned operation verified'],
      ['API request on behalf of a user',4,'Delegated operation verified'],
      ['API request without user delegation',3,'User-scoped operation withheld'],
    ] as const) {
      click(fixture)
      for (let i=0;i<steps;i++) click('Advance workload trace')
      expect(screen.getByRole('status')).toHaveTextContent(result)
      expect(Boolean(screen.queryByText('Modeled operation recorded'))).toBe(steps===4)
    }
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('separates verifier rejection and resource permission denial', () => {
    const report = vi.fn()
    render(<MutualPeerInspector report={report}/>)
    for (const [fixture,result] of [
      ['Expected trusted peer','Peer and permission verified'],
      ['Issuer outside trust policy','Peer authentication rejected'],
      ['Unexpected peer identity','Peer identity rejected'],
      ['Certificate outside validity','Certificate validity rejected'],
      ['Trusted peer without permission','Authenticated service denied'],
    ]) {
      click(fixture)
      click('Evaluate peer evidence')
      expect(screen.getByRole('status')).toHaveTextContent(result)
    }
    expect(screen.getByText('Authenticated worker')).toBeInTheDocument()
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('requires evidence of a cutover for static and managed credentials', () => {
    const report = vi.fn()
    render(<MachineRotationBench report={report}/>)
    click('Check lifecycle evidence')
    expect(screen.getByRole('status')).toHaveTextContent('A stale client loses access')
    click('Retire after verified cutover')
    click('Check lifecycle evidence')
    expect(screen.getByRole('status')).toHaveTextContent('Static secret cutover verified')
    click('Short-lived workload assertion')
    click('Check lifecycle evidence')
    expect(screen.getByRole('status')).toHaveTextContent('Renewal policy and cutover verified')
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
