import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DeviceDirectory, DeviceEvidence, DeviceQuota, DeviceReleaseReview, DeviceRevocation } from './DeviceSessionLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

it('retains distinct references and requires both inspections plus a rename', () => {
  const report = vi.fn()
  render(<DeviceDirectory report={report}/>)
  click('Phone app · My device')
  expect(screen.getByText('grant-58')).toBeVisible()
  click('Rename to Travel phone')
  expect(screen.getByText('grant-58')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Laptop browser · My device')
  expect(screen.getByText('grant-41')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('treats the cutoff as expired and withdraws only the reviewed phone grant', () => {
  const report = vi.fn()
  render(<DeviceRevocation report={report}/>)
  const list = screen.getByRole('list', { name: 'Ada’s session list' })
  expect(within(list).queryByText('grant-68')).toBeNull()
  click('Include inactive records')
  expect(within(list).getByText('Expired at cutoff')).toBeVisible()
  expect(within(list).queryByText('grant-72')).toBeNull()
  click('Review phone revocation')
  click('Keep phone active')
  expect(screen.queryByRole('status')).toBeNull()
  click('Review phone revocation')
  click('Confirm withdrawal of grant-58')
  expect(within(list).getByText('Renewal withdrawn')).toBeVisible()
  expect(within(list).getByText('Active')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('demonstrates stale counts and verifies serialization regardless of commit order', () => {
  const report = vi.fn()
  render(<DeviceQuota report={report}/>)
  const advance = () => { click('Advance enrollment'); click('Advance enrollment') }
  advance()
  expect(screen.getByRole('status')).toHaveTextContent('Capacity exceeded')
  click('Serialize count and insert')
  expect(screen.queryByRole('status')).toBeNull()
  advance()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Desktop enrollment first')
  advance()
  expect(screen.getByRole('status')).toHaveTextContent('Capacity held at two')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes weak signals, disputed enrollments and missing evidence', () => {
  const report = vi.fn()
  render(<DeviceEvidence report={report}/>)
  click('Review with the owner')
  expect(screen.getByRole('status')).toHaveTextContent('Reassess')
  click('Record weak signal')
  click('Unexpected enrollment')
  expect(screen.queryByRole('status')).toBeNull()
  click('Review with the owner')
  click('Missing context')
  click('Mark evidence incomplete')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires all integrated policy gates and clears outdated feedback after changes', () => {
  const report = vi.fn()
  render(<DeviceReleaseReview report={report}/>)
  click('Run release review')
  expect(screen.getByRole('status')).toHaveTextContent('Release gates remain open')
  screen.getAllByRole('checkbox').forEach(box => fireEvent.click(box))
  expect(screen.queryByRole('status')).toBeNull()
  click('Run release review')
  expect(screen.getByRole('status')).toHaveTextContent('Device policy verified')
  expect(report).toHaveBeenLastCalledWith(true)
})
