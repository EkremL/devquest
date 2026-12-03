import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { MigrationEvidence, ReleaseHandoff } from './DeliveryCommandCenter'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const select = (name: string, value: string) =>
  fireEvent.change(screen.getByRole('combobox', { name }), { target: { value } })

it('requires the failed rewrite and both successful migration paths', () => {
  const report = vi.fn()
  render(<MigrationEvidence report={report}/>)
  click('Existing database upgrade')
  click('Verify migration fixture')
  expect(screen.getByRole('status')).toHaveTextContent('Applied migration checksum mismatch')
  click('Apply a new versioned migration')
  click('Verify migration fixture')
  expect(screen.getByRole('status')).toHaveTextContent('Upgrade and existing rows verified')
  expect(report).toHaveBeenLastCalledWith(false)
  click('Clean installation')
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  click('Verify migration fixture')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires reviewing all candidates and the revised architecture handoff', () => {
  const report = vi.fn()
  render(<ReleaseHandoff report={report}/>)
  const evaluate = () => click('Evaluate final release candidate')
  evaluate()
  expect(screen.getByRole('status')).toHaveTextContent('Release candidate blocked')
  click('Candidate B · tests passed')
  evaluate()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Candidate C · evidence reconciled')
  evaluate()
  expect(report).toHaveBeenLastCalledWith(false)
  select('Authentication and authorization', 'The issuer grants access; Reports verifies evidence and enforces current ownership.')
  select('Operational limits and test evidence', 'The isolated tests prove their cases; live provider failover remains unperformed.')
  evaluate()
  expect(screen.getByRole('status')).toHaveTextContent('Eligible for a simulated tag')
  expect(report).toHaveBeenLastCalledWith(true)
})
