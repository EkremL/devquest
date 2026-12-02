import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { EndpointErrorAssertions, EndpointPathTest, EndpointScopeTest } from './EndpointTestsLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

it('separates anonymous and authority denial from dispatch', () => {
  const report = vi.fn()
  render(<EndpointPathTest report={report}/>)
  click('Run endpoint fixture')
  expect(screen.getByRole('status')).toHaveTextContent('HTTP 200')
  click('POST /reports')
  expect(screen.queryByRole('status')).toBeNull()
  click('Run endpoint fixture')
  expect(screen.getByRole('status')).toHaveTextContent('HTTP 401')
  click('Report reader'); click('Run endpoint fixture')
  expect(screen.getByRole('status')).toHaveTextContent('HTTP 403')
  expect(screen.getByText('Skipped')).toBeVisible()
  click('Report writer'); click('Run endpoint fixture')
  expect(screen.getByRole('status')).toHaveTextContent('HTTP 204')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps the manager scope independent of permission', () => {
  render(<EndpointScopeTest report={vi.fn()}/>)
  click('Manager')
  click('Run stored-scope fixture')
  expect(screen.getByText('One write')).toBeVisible()
  fireEvent.click(screen.getByRole('checkbox'))
  click('Run stored-scope fixture')
  expect(screen.getByText('No write')).toBeVisible()
  click('Administrator'); click('Run stored-scope fixture')
  expect(screen.getByText('Explicit override')).toBeVisible()
})

it('requires the body assertion to catch disclosure before validating a repair', () => {
  const report = vi.fn()
  render(<EndpointErrorAssertions report={report}/>)
  click('Run error assertions')
  expect(screen.getByRole('status')).toHaveTextContent('incomplete')
  screen.getAllByRole('checkbox').forEach(control=>fireEvent.click(control))
  click('Run error assertions')
  expect(screen.getByText('Internal exception field detected')).toBeVisible()
  click('Use approved public error'); click('Run error assertions')
  expect(screen.getByRole('status')).toHaveTextContent('Error contract verified')
  expect(report).toHaveBeenLastCalledWith(true)
})
