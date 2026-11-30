import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { RequestFallback, RequestGate, RequestMethod, RequestOrder, RequestRegression } from './RequestAuthorizationLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const toggle = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }))

it('separates anonymous public access from an identity-only route', () => {
  const report = vi.fn()
  render(<RequestGate report={report}/>)
  click('Dispatch request fixture')
  expect(screen.getByText('200 · handler reached')).toBeVisible()
  click('GET /account/settings')
  expect(screen.queryByRole('status')).toBeNull()
  click('Dispatch request fixture')
  expect(screen.getByText('401 · authentication required')).toBeVisible()
  toggle('Authentication was established upstream')
  click('Dispatch request fixture')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('evaluates method-specific authorities and requires correct predictions across the comparisons', () => {
  const report = vi.fn()
  render(<RequestMethod report={report}/>)
  function predict(value: string) {
    fireEvent.change(screen.getByRole('combobox', { name: 'Predict authorization' }), { target: { value } })
    click('Check method decision')
  }
  predict('allow')
  click('PATCH')
  predict('allow')
  expect(screen.getByText(/Try your prediction again/)).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  predict('deny')
  click('work:edit')
  predict('allow')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('tracks first-match shadowing and verifies both specialized rules with discriminating roles', () => {
  const report = vi.fn()
  render(<RequestOrder report={report}/>)
  click('Trace first matching rule')
  expect(screen.getByText(/selected work:read/)).toBeVisible()
  click('Move manager rule up')
  click('Move admin rule up')
  click('Trace first matching rule')
  expect(screen.getByText('Selected rule allowed the caller')).toBeVisible()
  click('Admin · administration')
  click('Trace first matching rule')
  click('Manager · administration')
  click('Trace first matching rule')
  expect(screen.getByText(/selected ROLE_ADMIN/)).toBeVisible()
  expect(screen.getByText('Selected rule denied the caller')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('tests unlisted route and method under an explicit deny rule', () => {
  const report = vi.fn()
  render(<RequestFallback report={report}/>)
  click('Verify unlisted request')
  expect(screen.getByText('403 · no rule matched')).toBeVisible()
  toggle('Add explicit anyRequest().denyAll()')
  click('Verify unlisted request')
  expect(screen.getByText('403 · explicit fallback denied')).toBeVisible()
  click('DELETE /work/items')
  click('Verify unlisted request')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('holds release until both ordering and method regressions are fixed', () => {
  const report = vi.fn()
  render(<RequestRegression report={report}/>)
  click('Run request regression')
  expect(screen.getByText('Request contract blocked')).toBeVisible()
  toggle('Evaluate manager and admin routes before the broad read rule')
  click('Run request regression')
  expect(report).toHaveBeenLastCalledWith(false)
  toggle('Install the PATCH rule with its own edit grant')
  click('Run request regression')
  expect(screen.getByText('Request contract verified')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})
