import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { FirstTestBench, ProbeBehavior } from './BaselineWorkshop'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const check = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }))

it('keeps liveness available during database loss after the explicit GET rule', () => {
  const report = vi.fn()
  render(<ProbeBehavior report={report}/>)
  click('Send anonymous liveness request')
  expect(screen.getByRole('status')).toHaveTextContent('401')
  click('Run database fixture query')
  expect(screen.getByRole('status')).toHaveTextContent('query succeeded')
  check('Permit anonymous GET /live explicitly')
  check('PostgreSQL query available')
  click('Send anonymous liveness request')
  expect(screen.getByRole('status')).toHaveTextContent('200')
  expect(report).toHaveBeenLastCalledWith(false)
  click('Run database fixture query')
  expect(screen.getByRole('status')).toHaveTextContent('query unavailable')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('shows the failed HTTP test despite the passing context and requires a separate database case', () => {
  const report = vi.fn()
  render(<FirstTestBench report={report}/>)
  click('Run selected test fixture')
  expect(screen.getByRole('status')).toHaveTextContent('Context check passed')
  click('Anonymous liveness returns 200')
  click('Run selected test fixture')
  expect(screen.getByRole('status')).toHaveTextContent('Authentication is still required')
  check('Configure GET /live as public')
  click('Run selected test fixture')
  expect(screen.getByRole('status')).toHaveTextContent('HTTP check passed')
  expect(report).toHaveBeenLastCalledWith(false)
  click('Authenticated PostgreSQL query')
  click('Run selected test fixture')
  expect(screen.getByRole('status')).toHaveTextContent('not run')
  expect(report).toHaveBeenLastCalledWith(true)
})
