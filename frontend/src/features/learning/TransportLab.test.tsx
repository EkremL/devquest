import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { BffTrace, ScriptBoundary, StorageLifecycle, TransportChannels, TransportRelease } from './TransportLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const toggle = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }))
const message = () => screen.getByRole('status')

it('compares explicit and ambient delivery with their prerequisites present and absent', () => {
  const report = vi.fn()
  render(<TransportChannels report={report}/>)
  const inspect = () => click('Inspect outbound request')
  inspect()
  expect(screen.getByText('No credential header')).toBeVisible()
  toggle('Client explicitly sets Authorization'); inspect()
  expect(screen.getByText('Authorization: Bearer [fixture]')).toBeVisible()
  click('HttpOnly session cookie'); inspect()
  expect(screen.getByText('No credential header')).toBeVisible()
  toggle('Browser finds an eligible session cookie'); inspect()
  expect(screen.getByText('Cookie: session=[fixture]')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('checks the full reload and independent-tab matrix without touching actual storage', () => {
  const report = vi.fn()
  render(<StorageLifecycle report={report}/>)
  for (const [store, reload, tab] of [
    ['In memory', 'Marker unavailable', 'Marker unavailable'],
    ['sessionStorage', 'Marker retained', 'Marker unavailable'],
    ['localStorage', 'Marker retained', 'Marker retained'],
  ]) {
    click(store)
    expect(screen.queryByRole('status')).toBeNull()
    click('Reload document')
    expect(message()).toHaveTextContent(reload)
    click('Open independent tab')
    expect(message()).toHaveTextContent(tab)
  }
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes value visibility from use of an available browser session', () => {
  const report = vi.fn()
  render(<ScriptBoundary report={report}/>)
  click('Page can read the value')
  expect(message()).toHaveTextContent('Review the custody boundary')
  click('Value stays outside page script')
  click('HttpOnly session cookie')
  click('Value stays outside page script')
  expect(message()).toHaveTextContent('still accompany')
  click('Same-origin Web Storage')
  click('Page can read the value')
  expect(message()).toHaveTextContent('Script-visible value')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps the two BFF hops distinct and stops denied commands before forwarding', () => {
  const report = vi.fn()
  render(<BffTrace report={report}/>)
  const advance = () => { click('Advance BFF trace'); click('Advance BFF trace') }
  advance()
  expect(screen.getByText('Explicit bearer on second hop')).toBeVisible()
  click('Report update'); advance()
  expect(screen.getByText('Proof required')).toBeVisible()
  expect(screen.getByText('No outbound call')).toBeVisible()
  toggle('Include valid request proof')
  expect(screen.queryByRole('status')).toBeNull()
  advance()
  expect(message()).toHaveTextContent('forwarded')
  click('Unlisted route'); advance()
  expect(screen.getByText('Route not allowed')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires separate guarded policies for both clients', () => {
  const report = vi.fn()
  render(<TransportRelease report={report}/>)
  const review = () => click('Review client transport')
  review()
  expect(message()).toHaveTextContent('needs revision')
  click('Session cookie to BFF'); review()
  expect(message()).toHaveTextContent('needs its accompanying guard')
  toggle('Verify CSRF protection on browser writes'); review()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Native phone app')
  click('Native secure store + explicit bearer')
  toggle('Verify secure storage, expiry and sign-out cleanup'); review()
  expect(message()).toHaveTextContent('Client design verified')
  expect(report).toHaveBeenLastCalledWith(true)
})
