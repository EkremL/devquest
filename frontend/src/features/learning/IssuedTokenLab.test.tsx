import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { IssuedGrantFlow, ServiceTokenPolicy, VerificationKeyHandoff } from './IssuedTokenLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', {name}))

describe('distributed issuance workbench', () => {
  it('stops the wrong destination before resource policy and traces a permitted owner', () => {
    const report = vi.fn()
    render(<IssuedGrantFlow report={report}/>)
    click('Archive')
    for (let i = 0; i < 3; i++) click('Advance credential journey')
    expect(screen.getByRole('status')).toHaveTextContent('Archive rejected the audience')
    expect(screen.getByText('Skipped')).toBeInTheDocument()
    click('Reports')
    for (let i = 0; i < 4; i++) click('Advance credential journey')
    expect(screen.getByRole('status')).toHaveTextContent('Report access permitted')
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('withholds acceptance until verification material is available', () => {
    const report = vi.fn()
    render(<VerificationKeyHandoff report={report}/>)
    click('Activate next signing key')
    click('Verify key handoff')
    expect(screen.getByRole('status')).toHaveTextContent('Key handoff incomplete')
    click('Provision next public key')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    click('Verify key handoff')
    expect(screen.getByRole('status')).toHaveTextContent('Key handoff verified')
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('distinguishes signature, issuer, and audience from successful credential acceptance', () => {
    const report = vi.fn()
    render(<ServiceTokenPolicy report={report}/>)
    for (const [control,outcome] of [
      ['Reports','Credential accepted'], ['Archive','Audience rejected'],
      ['Unexpected issuer','Issuer rejected'], ['Signature verification failed','Signature rejected'],
    ]) {
      click(control)
      click('Evaluate consumer policy')
      expect(screen.getByRole('status')).toHaveTextContent(outcome)
    }
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
