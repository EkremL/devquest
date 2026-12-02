import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CredentialRoute, FailureDomain, PolicyPlacement } from './DistributedTrustLab'

function click(name: string) {
  fireEvent.click(screen.getByRole('button', {name}))
}

describe('distributed trust laboratory', () => {
  it('traces sign-in, an independent allowed request and the wrong-audience boundary', () => {
    const report = vi.fn()
    render(<CredentialRoute report={report}/>)
    for (const [route,steps,outcome] of [
      ['Sign in',4,'New credential issued'],
      ['Open Reports',4,'Reports policy permits fixture'],
      ['Review Archive contract',3,'Reports audience is outside Archive contract'],
    ] as const) {
      click(route)
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
      for (let step = 0; step < steps; step++) click('Advance request route')
      expect(screen.getByRole('status')).toHaveTextContent(outcome)
    }
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('separates local verification from introspection, invalid evidence and routing failure', () => {
    const report = vi.fn()
    render(<FailureDomain report={report}/>)
    const compare = () => click('Compare issuance and existing access')
    compare()
    expect(screen.getByRole('status')).toHaveTextContent('Existing request verified')
    expect(screen.getByRole('status')).toHaveTextContent('Issuance unavailable')
    click('Remote introspection')
    compare()
    expect(screen.getByRole('status')).toHaveTextContent('Introspection unavailable')
    click('Local verification')
    fireEvent.click(screen.getByRole('checkbox', {name:'Credential and required verification material usable'}))
    compare()
    expect(screen.getByRole('status')).toHaveTextContent('Credential evidence rejected')
    click('Gateway offline')
    compare()
    expect(screen.getByRole('status')).toHaveTextContent('Gateway route unavailable')
    expect(screen.getByRole('status')).toHaveTextContent('Issuance available')
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('requires current ownership and withholds access without a remote policy verdict', () => {
    const report = vi.fn()
    render(<PolicyPlacement report={report}/>)
    const evaluate = () => click('Evaluate ownership policy')
    const owner = screen.getByRole('checkbox', {name:'Caller is current owner'})
    evaluate()
    expect(screen.getByRole('status')).toHaveTextContent('Owner allowed')
    fireEvent.click(owner)
    evaluate()
    expect(screen.getByRole('status')).toHaveTextContent('Non-owner denied')
    click('Central policy decision')
    fireEvent.click(owner)
    evaluate()
    expect(screen.getByRole('status')).toHaveTextContent('Owner allowed')
    fireEvent.click(screen.getByRole('checkbox', {name:'Central policy service responds'}))
    evaluate()
    expect(screen.getByRole('status')).toHaveTextContent('Policy dependency unavailable')
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
