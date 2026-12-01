import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { RotationLineage, RotationRace, RotationResponse, RotationReuse, RotationTransition } from './RotationReuseLab'

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const toggle = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }))

it('preserves the predecessor after rollback and commits exactly one successor', () => {
  const report = vi.fn()
  render(<RotationTransition report={report}/>)
  click('Stage replacement')
  click('Roll back staged changes')
  expect(screen.getByText('Rollback kept the predecessor active')).toBeVisible()
  click('Stage replacement')
  click('Commit replacement')
  expect(screen.getByText('Exactly one successor is active')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes family lineage from an independent grant', () => {
  const report = vi.fn()
  render(<RotationLineage report={report}/>)
  click(/A1 · replaced/)
  click(/A2 · active/)
  expect(screen.getByText('Family A · current successor to A1')).toBeVisible()
  click('B1 · independent family')
  expect(screen.getByText('Family B · independent grant')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires verified reuse before applying limited containment', () => {
  const report = vi.fn()
  render(<RotationReuse report={report}/>)
  click('Classify the evidence')
  expect(screen.getByRole('button', { name: 'Withdraw the affected family' })).toBeDisabled()
  click('Replaced row · proof verified')
  click('Classify the evidence')
  expect(screen.getByText('Verified reuse · actor unresolved')).toBeVisible()
  click('Withdraw the affected family')
  expect(screen.getByText(/independent family B active/)).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('permits only the first protected transition in either writer order', () => {
  const report = vi.fn()
  render(<RotationRace report={report}/>)
  const run = () => { click('Let the first writer commit'); click('Evaluate the second writer') }
  run()
  expect(screen.getByText('Writer A committed the only successor')).toBeVisible()
  expect(screen.getByText('Zero rows · issuance stopped')).toBeVisible()
  click('Writer B first')
  run()
  expect(screen.getByText('Writer B committed the only successor')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires evidence, correct scope and legitimate recovery in the final review', () => {
  const report = vi.fn()
  render(<RotationResponse report={report}/>)
  click('Review incident plan')
  expect(screen.getByText('Rotation incident plan incomplete')).toBeVisible()
  toggle('Classify reuse without attributing the actor')
  toggle('Contain family A and preserve independent grants')
  click('Review incident plan')
  expect(report).toHaveBeenLastCalledWith(false)
  toggle('Require fresh authorization and coordinate future client renewals')
  click('Review incident plan')
  expect(report).toHaveBeenLastCalledWith(true)
})
