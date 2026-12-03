import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DatabaseConnectivity, EnvironmentReadiness } from './EnvironmentWorkshop'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

it('requires the separately observed DataGrip connection and app repair', () => {
  const report = vi.fn()
  render(<DatabaseConnectivity report={report}/>)
  click('Test selected connection')
  expect(screen.getByRole('status')).toHaveTextContent('DataGrip connected')
  click('Application')
  click('Test selected connection')
  expect(screen.getByRole('status')).toHaveTextContent('Connection refused')
  fireEvent.change(screen.getByRole('combobox', { name: 'Application port' }), { target: { value: '55432' } })
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  click('Test selected connection')
  expect(screen.getByRole('status')).toHaveTextContent('Application connected')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('separates core readiness, missing container evidence, and a blocked build', () => {
  const report = vi.fn()
  render(<EnvironmentReadiness report={report}/>)
  click('Evaluate readiness')
  expect(screen.getByRole('status')).toHaveTextContent('Core development ready')
  click('Container-backed test execution')
  fireEvent.change(screen.getByRole('combobox', { name: 'Verification target' }), { target: { value:'Container integration suite' } })
  click('Evaluate readiness')
  expect(screen.getByRole('status')).toHaveTextContent('Container verification deferred')
  click('Fresh machine with incompatible Maven JDK')
  click('Evaluate readiness')
  expect(screen.getByRole('status')).toHaveTextContent('Build blocked')
  expect(report).toHaveBeenLastCalledWith(true)
})
