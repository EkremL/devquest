import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ArchitectureAdapters, ArchitectureConsistency, ArchitecturePlacement, ArchitectureRelease, ArchitectureTrace } from './AuthorizationArchitectureLab'

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const toggle = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }))

it('inspects entry and service boundaries and requires storage scope', () => {
  const report = vi.fn()
  render(<ArchitecturePlacement report={report}/>)
  click('Review placement')
  expect(screen.getByText('Review blocked at an unprotected boundary')).toBeVisible()
  click(/HTTP entry/)
  click(/Shared service/)
  toggle('Enforce current object policy at the shared service')
  click('Review placement')
  expect(report).toHaveBeenLastCalledWith(false)
  toggle('Constrain storage access to the approved scope')
  click('Review placement')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('stops at the first decisive guard and never fetches the concealed record', () => {
  const report = vi.fn()
  render(<ArchitectureTrace report={report}/>)
  click('Evaluate HTTP entry')
  expect(screen.getByText('403 · entry denied')).toBeVisible()
  expect(screen.getAllByText('Skipped')).toHaveLength(2)
  for (const caseName of ['Verified owner', 'Manager with current assignment', 'Manager after reassignment']) {
    click(caseName)
    click('Evaluate HTTP entry')
    click('Evaluate object policy')
  }
  expect(screen.getByText('404 · task unavailable')).toBeVisible()
  expect(screen.getByText('Skipped')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('connects distinct request and method policy hooks', () => {
  const report = vi.fn()
  render(<ArchitectureAdapters report={report}/>)
  click('Verify the adapter contract')
  toggle('Attach the request manager to the selected rule')
  click('Verify the adapter contract')
  expect(screen.getByText('Request decision connected')).toBeVisible()
  click('Method permission evaluator')
  click('Verify the adapter contract')
  expect(screen.getByText('Framework hook missing')).toBeVisible()
  toggle('Register the evaluator on the method expression handler')
  click('Verify the adapter contract')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('reconciles a worker with current shared object policy', () => {
  const report = vi.fn()
  render(<ArchitectureConsistency report={report}/>)
  click('Run the service case')
  click('Internal review worker')
  click('Run the service case')
  expect(screen.getByText('Worker policy connection missing')).toBeVisible()
  toggle('Connect the worker to the shared service policy')
  click('Run the service case')
  toggle('Current assignment matches the stored team')
  click('Run the service case')
  expect(screen.getByText('Shared guard denied')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires both minimal audit evidence and deny-path tests across callers', () => {
  const report = vi.fn()
  render(<ArchitectureRelease report={report}/>)
  click('Review authorization release')
  toggle('Record the stage and reason code with the correlation ID')
  click('Review authorization release')
  expect(report).toHaveBeenLastCalledWith(false)
  toggle('Include both paths with a missing grant and a stale assignment')
  click('Review authorization release')
  expect(report).toHaveBeenLastCalledWith(true)
})
