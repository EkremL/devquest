import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { CorrelationPrivacy, DelegationEvidence, RecipientPrivilege } from './IdentityPropagationLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', {name}))

describe('identity propagation workbenches', () => {
  it('rejects the original audience and excess privilege independently', () => {
    const report = vi.fn()
    render(<RecipientPrivilege report={report}/>)
    for (const [fixture,result] of [
      ['Original Service A grant','Recipient rejected'],
      ['Overbroad Service B grant','Privilege policy rejected'],
      ['Narrow Service B grant','Downstream credential accepted'],
    ]) {
      click(fixture)
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
      click('Evaluate recipient and privilege')
      expect(screen.getByRole('status')).toHaveTextContent(result)
    }
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('distinguishes verification, freshness and authenticated actor binding', () => {
    const report = vi.fn()
    render(<DelegationEvidence report={report}/>)
    for (const [fixture,result] of [
      ['Approved delegation','Delegation verified'],
      ['Signature evidence rejected','No trusted delegation established'],
      ['Calling-service identity mismatch','Actor contract rejected'],
      ['Outside validity window','Validity window rejected'],
    ]) {
      click(fixture)
      click('Inspect signed context')
      expect(screen.getByRole('status')).toHaveTextContent(result)
    }
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('places correlation outside policy and excludes raw credentials and profiles', () => {
    const report = vi.fn()
    render(<CorrelationPrivacy report={report}/>)
    click('Review metadata destinations')
    expect(screen.getByRole('status')).toHaveTextContent('Metadata review needs changes')
    for (const [field,value] of [
      ['Opaque subject reference','policy'],['Verified actor reference','policy'],['Correlation identifier','log'],
      ['Full user profile','omit'],['Raw credential','omit'],
    ]) {
      fireEvent.change(screen.getByRole('combobox',{name:field}),{target:{value}})
    }
    click('Review metadata destinations')
    expect(screen.getByRole('status')).toHaveTextContent('Minimized metadata approved')
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
