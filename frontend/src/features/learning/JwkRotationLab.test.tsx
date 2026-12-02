import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { KeyCacheTrace, PublicSetInspector, RotationTimeline } from './JwkRotationLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button',{name}))

describe('RSA and JWKS workbench', () => {
  it('distinguishes the matching signing key from unrelated or differently purposed records', () => {
    const report = vi.fn()
    render(<PublicSetInspector report={report}/>)
    for(const [key,result] of [
      ['Signing key R1','Candidate ineligible'],
      ['Signing key R2','Eligible verification key'],
      ['Encryption key E1','Candidate ineligible'],
    ]) {
      click(key)
      click('Check key eligibility')
      expect(screen.getByRole('status')).toHaveTextContent(result)
    }
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('covers warm outage, refresh hit, unknown key and unavailable refresh', () => {
    const report = vi.fn()
    render(<KeyCacheTrace report={report}/>)
    const run = () => click('Resolve verification key')
    const endpoint = screen.getByRole('checkbox',{name:'Trusted endpoint reachable'})
    fireEvent.click(endpoint)
    run()
    expect(screen.getByRole('status')).toHaveTextContent('Warm cache verified signature')
    click('Stale set missing R2')
    run()
    expect(screen.getByRole('status')).toHaveTextContent('Verification unavailable')
    fireEvent.click(endpoint)
    run()
    expect(screen.getByRole('status')).toHaveTextContent('Refresh supplied matching key')
    click('Unknown key ID')
    run()
    expect(screen.getByRole('status')).toHaveTextContent('Key unknown after refresh')
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('requires publication by the propagation boundary and retirement after the acceptance window', () => {
    const report = vi.fn()
    render(<RotationTimeline report={report}/>)
    const run = () => click('Evaluate rotation schedule')
    const publish = screen.getByRole('slider',{name:/Publish R2/})
    const retire = screen.getByRole('slider',{name:/Retire R1/})
    fireEvent.change(publish,{target:{value:'3'}})
    fireEvent.change(retire,{target:{value:'20'}})
    run()
    expect(screen.getByRole('status')).toHaveTextContent('Rotation creates a verification gap')
    fireEvent.change(retire,{target:{value:'21'}})
    run()
    expect(screen.getByRole('status')).toHaveTextContent('Both key generations covered')
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
