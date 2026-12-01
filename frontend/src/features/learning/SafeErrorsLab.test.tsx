import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { FailureRelease, PublicErrors, SafeErrorCorrelation, ValidationPipeline, WritableProjection } from './SafeErrorsLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const toggle = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }))

it('checks the canonical value, empty value and exact length boundary', () => {
  const report = vi.fn()
  render(<ValidationPipeline report={report}/>)
  const run = () => { click('Advance command check'); click('Advance command check') }
  run()
  expect(screen.getByRole('status')).toHaveTextContent('shape accepted')
  click('Whitespace only')
  expect(screen.queryByRole('status')).toBeNull()
  run()
  expect(screen.getByRole('status')).toHaveTextContent('shape rejected')
  click('Length limit'); run()
  expect(screen.getByText('24 units · accepted')).toBeVisible()
  click('Over the limit'); run()
  expect(screen.getByText('25 units · rejected')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires exactly the editable fields in the modeled request contract', () => {
  const report = vi.fn()
  render(<WritableProjection report={report}/>)
  toggle('Title'); toggle('Description'); toggle('Server-controlled workflow state')
  click('Verify writable contract')
  expect(screen.getByRole('status')).toHaveTextContent('needs adjustment')
  toggle('Server-controlled workflow state')
  expect(screen.queryByRole('status')).toBeNull()
  click('Verify writable contract')
  expect(screen.getByText('String title;')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps comparable authentication failures identical and denial separate', () => {
  const report = vi.fn()
  render(<PublicErrors report={report}/>)
  click('Inspect public response')
  const initial=screen.getByRole('status').textContent
  expect(initial).toContain('HTTP 401')
  expect(initial).toContain('WWW-Authenticate')
  click('Incorrect proof')
  expect(screen.queryByRole('status')).toBeNull()
  click('Inspect public response')
  expect(screen.getByRole('status').textContent).toEqual(initial)
  click('Authenticated but denied')
  click('Inspect public response')
  expect(screen.getByRole('status')).toHaveTextContent('HTTP 403')
  expect(screen.getByRole('status')).not.toHaveTextContent('WWW-Authenticate')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('links diagnostics by exact correlation and clears stale feedback on change', () => {
  const report = vi.fn()
  render(<SafeErrorCorrelation report={report}/>)
  click('req-58 · service error')
  expect(screen.getByRole('status')).toHaveTextContent('Correlation ID differs')
  click('req-41 · validation')
  expect(screen.getByRole('status')).toHaveTextContent('REPORT_INPUT_INVALID')
  click('Service temporarily unavailable')
  expect(screen.queryByRole('status')).toBeNull()
  click('req-58 · service error')
  expect(screen.getByRole('status')).toHaveTextContent('DEPENDENCY_UNAVAILABLE')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps invalid, denied and unavailable decisions from writing', () => {
  const report = vi.fn()
  render(<FailureRelease report={report}/>)
  const run = () => click('Verify command outcome')
  run()
  expect(screen.getByRole('status')).toHaveTextContent('HTTP 400 · report unchanged')
  toggle('Command meets validation constraints')
  click('Policy denies access'); run()
  expect(screen.getByRole('status')).toHaveTextContent('HTTP 403 · report unchanged')
  click('Policy unavailable'); run()
  expect(screen.getByRole('status')).toHaveTextContent('HTTP 503 · report unchanged')
  click('Verified access'); run()
  expect(screen.getByRole('status')).toHaveTextContent('HTTP 200 · report updated')
  expect(report).toHaveBeenLastCalledWith(true)
})
