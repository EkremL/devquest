import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ProviderPatchBay, ProviderReleaseContract } from './ProviderDispatch'

const click = (name: string) => fireEvent.click(screen.getByRole('button',{name}))

describe('provider evidence', () => {
  it('shows actual dispatch and allows correcting an incorrect prediction', () => {
    const report = vi.fn()
    render(<ProviderPatchBay report={report}/>)
    click('JWT provider')
    click('Check dispatch')
    expect(screen.getByRole('status')).toHaveTextContent('Review the selected port')
    click('Inspect returned result')
    expect(screen.getByRole('status')).toHaveTextContent('0 of 3')
    click('Try this input again')
    for(const [fixture,provider] of [['Password input','DAO provider'],['Bearer input','JWT provider'],['Unbound fixture input','No supported provider']]){
      click(fixture)
      click(provider)
      click('Check dispatch')
      click('Inspect returned result')
    }
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('requires routing, rejected proof, account rejection and success receipts', () => {
    const report = vi.fn()
    render(<ProviderReleaseContract report={report}/>)
    click('Active account · matching proof')
    expect(screen.getByText('ProviderNotFoundException')).toBeVisible()
    click('Attach DAO provider')
    click('Active account · mismatched proof')
    expect(screen.getByText('BadCredentialsException')).toBeVisible()
    click('Locked account · matching proof')
    expect(screen.getByText('LockedException')).toBeVisible()
    click('Active account · matching proof')
    expect(screen.getByText('Trusted Authentication')).toBeVisible()
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
