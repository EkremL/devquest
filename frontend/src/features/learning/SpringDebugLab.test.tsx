import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { BrowserEvidenceDesk, DebugIncidentReview, SecurityDecisionTrace, SecurityMatcherBench } from './SpringDebugLab'

describe('Spring Security diagnostics workbenches', () => {
  it('distinguishes authentication failures, authority denials, and successful controller calls', () => {
    const report = vi.fn()
    render(<SecurityDecisionTrace report={report}/>)
    for (const [name, steps, outcome] of [
      ['No session identity', 3, '401 · Entry point'],
      ['Invalid Basic credentials', 2, '401 · Basic authentication entry point'],
      ['Signed in without authority', 3, '403 · Access denied handler'],
      ['Signed in with authority', 4, '200 · Controller reached'],
    ] as const) {
      fireEvent.click(screen.getByRole('button', { name }))
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
      for (let step = 0; step < steps; step++) {
        fireEvent.click(screen.getByRole('button', { name: 'Advance request trace' }))
      }
      expect(screen.getByRole('status')).toHaveTextContent(outcome)
    }
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('resolves the active chain before evaluating the first matching rule', () => {
    const report = vi.fn()
    render(<SecurityMatcherBench report={report}/>)
    const run = screen.getByRole('button', { name: 'Resolve matching policy' })
    fireEvent.click(run)
    expect(screen.getByRole('status')).toHaveTextContent('Fallback chain')
    fireEvent.click(within(screen.getByRole('group', {name:'Chain order'})).getByText('Specific first'))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    fireEvent.click(run)
    expect(screen.getByRole('status')).toHaveTextContent('API chain · general API rule')
    fireEvent.click(within(screen.getByRole('group', {name:'Rule order'})).getByText('Specific first'))
    fireEvent.click(run)
    expect(screen.getByRole('status')).toHaveTextContent('API chain · report authority rule')
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('separates preflight and CSRF and requires a safe incident plan', () => {
    const report = vi.fn()
    const browser = render(<BrowserEvidenceDesk report={report}/>)
    const run = screen.getByRole('button', { name: 'Inspect browser evidence' })
    fireEvent.click(run)
    expect(screen.getByRole('status')).toHaveTextContent('Preflight rejected')
    fireEvent.click(screen.getByRole('checkbox', {name:'Apply scoped CORS policy before authentication'}))
    fireEvent.click(run)
    expect(screen.getByRole('status')).toHaveTextContent('Preflight accepted')
    fireEvent.click(screen.getByRole('button', {name:'Authenticated POST'}))
    fireEvent.click(run)
    expect(screen.getByRole('status')).toHaveTextContent('POST rejected by CsrfFilter')
    fireEvent.click(screen.getByRole('checkbox', {name:'Attach the expected CSRF proof'}))
    fireEvent.click(run)
    expect(screen.getByRole('status')).toHaveTextContent('POST accepted')
    expect(report).toHaveBeenLastCalledWith(true)
    browser.unmount()

    render(<DebugIncidentReview report={report}/>)
    for (const name of ['Response summary','Chain trace','Principal summary']) {
      fireEvent.click(screen.getByRole('button', {name}))
      fireEvent.click(screen.getByRole('button', {name:'Record evidence'}))
    }
    fireEvent.click(screen.getByRole('button', {name:'Correct the trusted authority mapping'}))
    const review = screen.getByRole('button', {name:'Review diagnostic plan'})
    fireEvent.click(review)
    expect(screen.getByRole('status')).toHaveTextContent('Diagnostic plan needs work')
    expect(report).toHaveBeenLastCalledWith(false)
    fireEvent.click(screen.getByRole('checkbox', {name:'Keep only sanitized event metadata'}))
    fireEvent.click(screen.getByRole('checkbox', {name:'Restore normal log levels after the reproduction'}))
    fireEvent.click(review)
    expect(screen.getByRole('status')).toHaveTextContent('Incident resolved safely')
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
