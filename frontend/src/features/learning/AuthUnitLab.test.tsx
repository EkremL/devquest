import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { AccountUnitMatrix, RefreshUnitTrace, RegistrationUnitTrace } from './AuthUnitLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

it('distinguishes a registration save from duplicate and encoder failures', () => {
  const report = vi.fn()
  render(<RegistrationUnitTrace report={report}/>)
  for (const [name, result] of [['Available name','One encoded account saved'],['Existing name','No write'],['Encoder unavailable','No write']]) {
    click(name)
    for (let step = 0; step < 3; step++) click('Advance registration trace')
    expect(screen.getByText(result)).toBeVisible()
  }
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires issuer interactions in addition to account-state outcomes', () => {
  const report = vi.fn()
  render(<AccountUnitMatrix report={report}/>)
  screen.getAllByRole('checkbox').slice(0,4).forEach(box=>fireEvent.click(box))
  click('Check account coverage')
  expect(screen.getByRole('status')).toHaveTextContent('evidence incomplete')
  fireEvent.click(screen.getByRole('checkbox',{name:'Verify issuer interactions'}))
  click('Check account coverage')
  expect(screen.getAllByText('Issuer untouched')).toHaveLength(3)
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes expired, unverified and verified retired grants', () => {
  const report = vi.fn()
  render(<RefreshUnitTrace report={report}/>)
  for (const [name,result] of [['Current, valid grant','Stage one rotation'],['Expired at the cutoff','No rotation'],['Unverified proof','No rotation or containment'],['Verified retired proof','Contain this family']]) {
    click(name)
    expect(screen.queryByRole('status')).toBeNull()
    click('Run refresh case')
    expect(screen.getByText(result)).toBeVisible()
  }
  expect(report).toHaveBeenLastCalledWith(true)
})
