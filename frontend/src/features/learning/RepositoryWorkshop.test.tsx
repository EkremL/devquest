import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DocumentationClaims, GitMilestone, LearningSequence } from './RepositoryWorkshop'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

it('checks that each revision matches the document and available evidence', () => {
  const report = vi.fn()
  render(<DocumentationClaims report={report}/>)
  const choose = (value: string) => {
    fireEvent.change(screen.getByRole('combobox', { name: 'Evidence-backed revision' }), { target: { value } })
    click('Verify revised claim')
  }
  choose('Authentication is production ready.')
  expect(screen.getByRole('status')).toHaveTextContent('needs stronger evidence')
  choose('The project starts locally. Authentication remains planned.')
  click('Lesson template')
  choose('Record a prediction, test command, observed result and open question.')
  expect(report).toHaveBeenLastCalledWith(false)
  click('Architecture record')
  choose('Document components, trust boundaries and planned verification separately.')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires matching evidence before tagging and tracks the branch independently', () => {
  const report = vi.fn()
  render(<GitMilestone report={report}/>)
  click('Tag verified module locally')
  expect(screen.getByRole('status')).toHaveTextContent('Reference unchanged')
  fireEvent.change(screen.getByRole('combobox', { name: 'Commit message' }), {
    target: { value: 'test: cover missing credentials' },
  })
  click('Create local commit')
  click('Inspect test evidence for r2')
  click('Tag verified module locally')
  expect(report).toHaveBeenLastCalledWith(false)
  click('Push branch')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires evidence in sequence and removes visit-local state when cleared', () => {
  const report = vi.fn()
  render(<LearningSequence report={report}/>)
  click('Run the targeted tests')
  expect(report).toHaveBeenLastCalledWith(false)
  for (const step of ['Study the behavior', 'Implement a small change', 'Debug a failing case', 'Run the targeted tests', 'Document and review']) click(step)
  expect(report).toHaveBeenLastCalledWith(true)
  click('Clear sequence')
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
})
