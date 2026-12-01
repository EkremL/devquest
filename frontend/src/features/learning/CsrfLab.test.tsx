import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { CsrfCookiePolicy, CsrfInventory, CsrfRelease, CsrfRepositories, CsrfTrace } from './CsrfLab'

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const message = () => screen.getByRole('status')

it('identifies cookie-carried sessions and tokens as ambient', () => {
  const report = vi.fn()
  render(<CsrfInventory report={report}/>)
  const classify = (route: string, carrier: string) => fireEvent.click(within(screen.getByRole('group', { name: route })).getByRole('button', { name: carrier }))
  classify('Renewal endpoint', 'Caller sets explicitly')
  expect(message()).toHaveTextContent('Recheck')
  classify('Renewal endpoint', 'Browser attaches')
  classify('Account settings', 'Browser attaches')
  classify('Bearer-only API', 'Caller sets explicitly')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('traces absent and mismatched proof to denial and matching proof to dispatch', () => {
  const report = vi.fn()
  render(<CsrfTrace report={report}/>)
  const advance = () => { for (let i = 0; i < 3; i++) click('Advance validation') }
  advance()
  expect(screen.getByText('Proof absent')).toBeVisible()
  expect(message()).toHaveTextContent('Filter stopped')
  click('Mismatched proof'); advance()
  expect(screen.getByText('Values differ')).toBeVisible()
  click('Matching proof')
  expect(screen.queryByRole('status')).toBeNull()
  advance()
  expect(message()).toHaveTextContent('Protected command reached')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes same-site Lax delivery from restrictive cross-site POST policies', () => {
  const report = vi.fn()
  render(<CsrfCookiePolicy report={report}/>)
  const evaluate = () => click('Evaluate cookie eligibility')
  evaluate()
  expect(message()).toHaveTextContent('Cookie eligible')
  click('Cross site'); evaluate()
  expect(message()).toHaveTextContent('Cookie withheld')
  click('Strict'); evaluate()
  expect(message()).toHaveTextContent('Cookie withheld')
  click('None + Secure'); evaluate()
  expect(message()).toHaveTextContent('Cookie eligible')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires inspection of all sources in both repository designs', () => {
  const report = vi.fn()
  render(<CsrfRepositories report={report}/>)
  const inspect = () => { click(/^Expected proof/); click(/^Submitted proof/); click(/^Binding check/) }
  inspect()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Signed double-submit design')
  expect(screen.queryByRole('status')).toBeNull()
  inspect()
  expect(message()).toHaveTextContent('bound to this login session')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps both cookie routes protected and requires an exclusive bearer boundary', () => {
  const report = vi.fn()
  render(<CsrfRelease report={report}/>)
  click('Run route checks')
  expect(message()).toHaveTextContent('settings route')
  screen.getAllByRole('checkbox').forEach(input => fireEvent.click(input))
  expect(screen.queryByRole('status')).toBeNull()
  click('Run route checks')
  expect(message()).toHaveTextContent('Route policies verified')
  expect(report).toHaveBeenLastCalledWith(true)
})
