import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { AuthenticationIntegrationJourney, IntegrationBinding, IntegrationStartup } from './ContainerIntegrationLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button',{name}))

it('distinguishes runtime, database readiness and application startup', () => {
  const report=vi.fn()
  render(<IntegrationStartup report={report}/>)
  for (const [name,steps,outcome] of [
    ['Runtime unavailable',2,'Stopped at runtime'],
    ['Database still starting',3,'Waiting for database readiness'],
    ['Ready test environment',4,'Test context ready'],
  ] as const) {
    click(name)
    expect(screen.queryByRole('status')).toBeNull()
    for(let step=0;step<steps;step++) click('Advance startup')
    expect(screen.getByRole('status')).toHaveTextContent(outcome)
  }
  expect(report).toHaveBeenLastCalledWith(true)
})

it('rejects the hardcoded endpoint and distinguishes supported binding sources', () => {
  const report=vi.fn()
  render(<IntegrationBinding report={report}/>)
  click('Resolve datasource fixture')
  expect(screen.getByRole('status')).toHaveTextContent('Connection target mismatch')
  for(const option of ['Dynamic property suppliers','Boot service connection']) {
    click(option);click('Resolve datasource fixture')
    expect(screen.getByRole('status')).toHaveTextContent('Fixture endpoint resolved')
  }
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires both outcomes for each authentication stage', () => {
  const report=vi.fn()
  render(<AuthenticationIntegrationJourney report={report}/>)
  for(const stage of ['Registration','Login','Protected request','Refresh']) {
    click(stage);click('Inspect journey evidence')
  }
  expect(report).toHaveBeenLastCalledWith(false)
  fireEvent.click(screen.getByRole('checkbox'))
  for(const stage of ['Registration','Login','Protected request','Refresh']) {
    click(stage);click('Inspect journey evidence')
  }
  expect(screen.getByRole('status')).toHaveTextContent('no successor')
  expect(report).toHaveBeenLastCalledWith(true)
})
