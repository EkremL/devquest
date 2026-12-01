import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { InjectionRelease, QueryBindings, SortContracts, StoredTextTrace, UploadAdmission } from './InjectionBoundaryLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const status = () => screen.getByRole('status')

it('keeps the fixed statement when binding ordinary punctuation and missing data', () => {
  const report = vi.fn()
  render(<QueryBindings report={report}/>)
  click('Bind title and inspect')
  expect(status()).toHaveTextContent('One matching row')
  click('Owner’s notes')
  expect(screen.queryByRole('status')).toBeNull()
  click('Bind title and inspect')
  expect(screen.getByText("Owner's notes")).toBeVisible()
  expect(screen.getByText('SELECT id FROM reports WHERE title = ?')).toBeVisible()
  click('Absent report')
  click('Bind title and inspect')
  expect(status()).toHaveTextContent('Zero matching rows')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('resolves allowed sort choices and rejects unsupported choices on both paths', () => {
  const report = vi.fn()
  render(<SortContracts report={report}/>)
  for (const path of ['JPA repository', 'Native report query']) {
    click(path)
    for (const choice of ['Newest first', 'Alphabetic', 'Unsupported preference']) {
      click(choice)
      click('Resolve sort contract')
      expect(status()).toHaveTextContent(choice === 'Unsupported preference' ? 'Unsupported preference rejected' : 'Fixed query choice resolved')
    }
  }
  expect(report).toHaveBeenLastCalledWith(true)
})

it('separates JSON and text insertion from HTML text escaping', () => {
  const report = vi.fn()
  render(<StoredTextTrace report={report}/>)
  for (const destination of ['JSON response','Browser text node','Server HTML text']) {
    click(destination)
    expect(screen.queryByRole('status')).toBeNull()
    click('Advance output trace')
    click('Advance output trace')
    expect(status()).toHaveTextContent('Output boundary verified')
  }
  expect(screen.getByText('&lt;Draft&gt; &amp; review')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('rejects unsupported uploads and holds the file when scanning is unavailable', () => {
  const report = vi.fn()
  render(<UploadAdmission report={report}/>)
  for (const [name, result] of [
    ['Approved document','Release after checks'],
    ['Over size limit','Reject before processing'],
    ['Scan unavailable','Keep in quarantine'],
    ['Media type mismatch','Reject before processing'],
  ]) {
    click(name)
    click('Evaluate upload policy')
    expect(status()).toHaveTextContent(result)
  }
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires all three independent release controls', () => {
  const report = vi.fn()
  render(<InjectionRelease report={report}/>)
  click('Verify report boundaries')
  expect(status()).toHaveTextContent('need review')
  screen.getAllByRole('checkbox').forEach(box=>fireEvent.click(box))
  expect(screen.queryByRole('status')).toBeNull()
  click('Verify report boundaries')
  expect(status()).toHaveTextContent('All report boundaries verified')
  expect(report).toHaveBeenLastCalledWith(true)
})
