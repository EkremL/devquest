import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EdgeDecisionTrace, EdgeAvailability, RelayProvenance } from './GatewayTrustLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', {name}))

describe('gateway trust workbenches', () => {
  it('identifies the stopping boundary and keeps the protected operation out of denied paths', () => {
    const report = vi.fn()
    render(<EdgeDecisionTrace report={report}/>)
    for (const [fixture,steps,result] of [
      ['No verified credential',1,'Authentication stopped the request'],
      ['Verified caller without route permission',2,'Gateway policy denied the route'],
      ['Route allowed for a non-owner',3,'Resource policy denied the record'],
      ['Route allowed for the owner',4,'Protected operation permitted'],
    ] as const) {
      click(fixture)
      for (let i=0;i<steps;i++) click('Advance gateway trace')
      expect(screen.getByRole('status')).toHaveTextContent(result)
      expect(Boolean(screen.queryByText('Fictional read recorded'))).toBe(steps===4)
    }
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('does not let relay change the audience or caller metadata establish identity', () => {
    const report = vi.fn()
    render(<RelayProvenance report={report}/>)
    for (const [fixture,result] of [
      ['Relay to intended Reports','Recipient contract satisfied'],
      ['Review Archive recipient','Audience mismatch withheld'],
      ['Review incoming identity metadata','Caller metadata is not identity evidence'],
      ['Review authenticated intermediary','Trusted context available'],
    ]) {
      click(fixture)
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
      click('Inspect provenance')
      expect(screen.getByRole('status')).toHaveTextContent(result)
    }
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('distinguishes restored ingress from an unavailable destination', () => {
    const report = vi.fn()
    render(<EdgeAvailability report={report}/>)
    click('Evaluate public route')
    expect(screen.getByRole('status')).toHaveTextContent('Public route unavailable')
    fireEvent.click(screen.getByRole('checkbox',{name:'Bring a redundant controlled gateway replica online'}))
    click('Evaluate public route')
    expect(screen.getByRole('status')).toHaveTextContent('Public route can proceed')
    click('Reports unavailable')
    click('Evaluate public route')
    expect(screen.getByRole('status')).toHaveTextContent('Reports still unavailable')
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
