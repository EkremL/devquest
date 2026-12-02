import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { OAuthCodeTrace, OAuthScopeBench, OAuthTokenPaths, PkceEvidenceBench } from './OAuthFoundationsLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button',{name}))

describe('OAuth foundations workbenches', () => {
  it('keeps the callback and code redemption separate and requires role inspection', () => {
    const report = vi.fn()
    render(<OAuthCodeTrace report={report}/>)
    for (const name of ['Resource owner','Client application','Authorization server','Resource server']) click(name)
    for (let i=0;i<3;i++) click('Advance authorization exchange')
    expect(screen.getByText('Callback carries short-lived code and state')).toBeInTheDocument()
    click('Advance authorization exchange')
    expect(screen.getByText(/POST \/token · authorization_code/)).toBeInTheDocument()
    expect(screen.getByText('This provider profile issued access only.')).toBeInTheDocument()
    click('Advance authorization exchange')
    expect(screen.getByRole('status')).toHaveTextContent('Authorization Code flow traced')
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('separates verifier correctness from expiration', () => {
    const report = vi.fn()
    render(<PkceEvidenceBench report={report}/>)
    for (const [name,result] of [
      ['Different verifier','PKCE verification rejected'],
      ['Original verifier, expired code','Code lifetime rejected'],
      ['Original verifier','Code redemption accepted'],
    ]) {
      click(name)
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
      click('Evaluate code redemption')
      expect(screen.getByRole('status')).toHaveTextContent(result)
    }
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('covers confidential client rejection and both token representations', () => {
    const report = vi.fn()
    render(<OAuthTokenPaths report={report}/>)
    const run = () => click('Run machine grant fixture')
    run()
    expect(screen.getByRole('status')).toHaveTextContent('Opaque service token verified')
    click('JWT access token')
    run()
    expect(screen.getByRole('status')).toHaveTextContent('JWT service token verified')
    click('Client authentication failed')
    run()
    expect(screen.getByRole('status')).toHaveTextContent('No token issued')
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('evaluates the issued scope and ownership independently', () => {
    const report = vi.fn()
    render(<OAuthScopeBench report={report}/>)
    const run = () => click('Evaluate scope and consent')
    fireEvent.click(screen.getByRole('checkbox',{name:'Request read and write'}))
    run()
    expect(screen.getByRole('status')).toHaveTextContent('Report read allowed')
    click('Modify a report')
    run()
    expect(screen.getByRole('status')).toHaveTextContent('Issued scope insufficient')
    click('Read a report')
    fireEvent.click(screen.getByRole('checkbox',{name:'Subject owns the current report'}))
    run()
    expect(screen.getByRole('status')).toHaveTextContent('Resource ownership denied')
    fireEvent.click(screen.getByRole('checkbox',{name:/Resource owner approves/}))
    run()
    expect(screen.getByRole('status')).toHaveTextContent('No grant issued')
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
