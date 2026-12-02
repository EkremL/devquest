import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DependencyReview, IndependentGuards, LayeredOperations, LayeredRelease, LayeredReportTrace } from './DefenseDepthLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const status = () => screen.getByRole('status')

it('stops at the enforcing boundary and covers each modeled outcome', () => {
  const report = vi.fn()
  render(<LayeredReportTrace report={report}/>)
  for (const [fixture, steps] of [
    ['Approved report write', 4],
    ['Origin link outside scope', 1],
    ['Request over size policy', 2],
    ['Workspace ownership denied', 3],
    ['Duplicate report revision', 4],
  ] as const) {
    click(fixture)
    expect(screen.queryByRole('status')).toBeNull()
    for (let i=0; i<steps; i++) click('Advance layer trace')
    expect(status()).toHaveTextContent(fixture==='Approved report write'?'Write committed':'Write prevented')
    if (fixture==='Origin link outside scope') expect(screen.getAllByText('Skipped')).toHaveLength(3)
  }
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes stale shared evidence from a current independent check', () => {
  const report = vi.fn()
  render(<IndependentGuards report={report}/>)
  click('Evaluate ownership controls')
  expect(status()).toHaveTextContent('Shared stale evidence')
  click('Independent current ownership check')
  expect(screen.queryByRole('status')).toBeNull()
  click('Evaluate ownership controls')
  expect(status()).toHaveTextContent('stopped the write')
  fireEvent.click(screen.getByRole('checkbox'))
  click('Evaluate ownership controls')
  expect(status()).toHaveTextContent('Current ownership verified')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes a prevented burst, unexpected commit and evidence gap', () => {
  const report = vi.fn()
  render(<LayeredOperations report={report}/>)
  click('Review service signals')
  click('Unexpected committed action')
  click('Start incident response')
  click('Missing audit interval')
  click('Review service signals')
  expect(status()).toHaveTextContent('Reconsider')
  click('Restore evidence collection')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('matches a dependency action to current deployment evidence', () => {
  const report = vi.fn()
  render(<DependencyReview report={report}/>)
  click('Prioritize supported fix')
  click('Build utility')
  click('Assess scope and build impact')
  click('Updated dependency')
  click('Verify deployed fix')
  expect(status()).toHaveTextContent('Review action recorded')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires four independent release checks', () => {
  const report = vi.fn()
  render(<LayeredRelease report={report}/>)
  click('Run layered release review')
  expect(status()).toHaveTextContent('evidence incomplete')
  click('Constrain ingress and default new routes to deny')
  click('Ownership')
  click('Verify workspace ownership at the service')
  click('Revision storage')
  click('Enforce unique revisions in the database')
  click('Audit operations')
  click('Verify audit signals and assign response ownership')
  click('Run layered release review')
  expect(status()).toHaveTextContent('Layered release verified')
  expect(report).toHaveBeenLastCalledWith(true)
})
