import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ReleaseBoundaryAudit, ReleaseDecisionConsole, ReleaseLifecycleBench } from './ReleaseArchitectureLab'

const click = (name:string) => fireEvent.click(screen.getByRole('button',{name}))
const toggle = (name:RegExp) => fireEvent.click(screen.getByRole('checkbox',{name}))

it('requires credential and ownership evidence before approving protected effects', () => {
  const report=vi.fn()
  render(<ReleaseBoundaryAudit report={report}/>)
  click('Run boundary evidence')
  expect(screen.getByRole('status')).toHaveTextContent('Credential policy unverified')
  toggle(/Require verified signature/)
  click('Run boundary evidence')
  expect(screen.getByRole('status')).toHaveTextContent('Record control is a blocker')
  toggle(/Enforce current/)
  click('Run boundary evidence')
  click('Verified non-owner')
  click('Run boundary evidence')
  expect(screen.getByRole('status')).toHaveTextContent('Non-owner denied')
  click('Invalid credential')
  click('Run boundary evidence')
  expect(screen.getByRole('status')).toHaveTextContent('Credential rejected')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires expiry, refresh and custody independently', () => {
  const report=vi.fn()
  render(<ReleaseLifecycleBench report={report}/>)
  toggle(/Rotate renewal/)
  toggle(/Keep signing material/)
  click('Evaluate lifecycle budget')
  expect(report).toHaveBeenLastCalledWith(false)
  fireEvent.change(screen.getByRole('slider'),{target:{value:'5'}})
  click('Evaluate lifecycle budget')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('separates blocked, scoped ready, and conditional decisions', () => {
  const report=vi.fn()
  render(<ReleaseDecisionConsole report={report}/>)
  click('Issue release decision')
  expect(screen.getByRole('status')).toHaveTextContent('Release blocked')
  for (const item of screen.getAllByRole('checkbox')) fireEvent.click(item)
  click('Issue release decision')
  expect(screen.getByRole('status')).toHaveTextContent('Modeled release requirements satisfied')
  click('Review optional provider path')
  click('Issue release decision')
  expect(screen.getByRole('status')).toHaveTextContent('Release blocked')
  toggle(/Disable the optional/)
  click('Issue release decision')
  expect(screen.getByRole('status')).toHaveTextContent('Conditional release only')
  expect(report).toHaveBeenLastCalledWith(true)
})
