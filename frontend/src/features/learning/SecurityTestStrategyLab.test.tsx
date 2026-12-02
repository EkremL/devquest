import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { MissingFilterEvidence, SecurityScenarioMatrix, SecurityTestLayers } from './SecurityTestStrategyLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const toggle = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }))

it('distinguishes configured coverage across all five test setups', () => {
  const report = vi.fn()
  render(<SecurityTestLayers report={report}/>)
  click('Inspect test boundary')
  expect(screen.getAllByText('Outside this test')).toHaveLength(2)
  for (const mode of ['MVC slice', 'MockMvc with filters', 'Application + test database', 'Browser end to end']) {
    click(mode)
    expect(screen.queryByRole('status')).toBeNull()
    click('Inspect test boundary')
  }
  expect(screen.getAllByText('Exercised')).toHaveLength(4)
  expect(screen.getByRole('status')).toHaveTextContent('identity provider is still a fixture')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes seeded identity from credential verification', () => {
  const report = vi.fn()
  render(<MissingFilterEvidence report={report}/>)
  click('Review suite evidence')
  expect(screen.getByRole('status')).toHaveTextContent('Servlet chain never invoked')
  click('Filter test with a seeded user')
  click('Review suite evidence')
  expect(screen.getByRole('status')).toHaveTextContent('identity supplied by fixture')
  click('Configured authentication test')
  click('Review suite evidence')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires response details and protected-state assertions', () => {
  const report = vi.fn()
  render(<SecurityScenarioMatrix report={report}/>)
  for (const fixture of ['Authorized write', 'Missing credential', 'Wrong workspace', 'Invalid report title', 'Duplicate revision']) toggle(fixture)
  click('Verify scenario coverage')
  expect(screen.getAllByText('State unverified')).toHaveLength(5)
  toggle('Assert protected state for each case')
  click('Verify scenario coverage')
  expect(screen.getByRole('status')).toHaveTextContent('evidence is incomplete')
  toggle('Assert approved response details')
  click('Verify scenario coverage')
  expect(screen.getByText('No additional write')).toBeVisible()
  expect(screen.getByText('Check the authentication challenge.')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})
