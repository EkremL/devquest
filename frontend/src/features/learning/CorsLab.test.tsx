import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { CorsCredentials, CorsOrigin, CorsPolicy, CorsRelease, CorsTrace } from './CorsLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const toggle = (name: string) => fireEvent.click(screen.getByRole('checkbox', { name }))
const choose = (name: string, value: string) => fireEvent.change(screen.getByRole('combobox', { name }), { target: { value } })

it('ignores path and compares scheme, host and effective port independently', () => {
  const report = vi.fn()
  render(<CorsOrigin report={report}/>)
  click('Compare origins')
  expect(screen.getByRole('status')).toHaveTextContent('Same origin')
  for (const target of ['https://api.example/api/tasks', 'http://desk.example/api/tasks', 'https://desk.example:8443/api/tasks']) {
    choose('Destination URL', target)
    expect(screen.queryByRole('status')).toBeNull()
    click('Compare origins')
    expect(screen.getByRole('status')).toHaveTextContent('Cross origin')
  }
  expect(report).toHaveBeenLastCalledWith(true)
})

it('sends a safelisted GET directly and waits for preflight before a JSON POST', () => {
  const report = vi.fn()
  render(<CorsTrace report={report}/>)
  const advance = () => click('Advance request trace')
  advance(); advance()
  expect(screen.getByRole('status')).toHaveTextContent('Actual request sent directly')
  click('POST JSON with X-Request-Id')
  advance()
  expect(screen.getByText(/OPTIONS \/api\/tasks/)).toBeVisible()
  expect(screen.getByText('Waiting for actual request')).toBeVisible()
  advance()
  expect(screen.getByText('Waiting for actual request')).toBeVisible()
  advance()
  expect(screen.getByRole('status')).toHaveTextContent('Preflight and actual request completed')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('surfaces each absent allowlist and requires a successful repaired policy', () => {
  const report = vi.fn()
  render(<CorsPolicy report={report}/>)
  const check = () => click('Check preflight policy')
  for (const [field, label] of [['Origin', /Allow desk.example/], ['Methods', /Allow POST/], ['Headers', /Allow X-Request-Id/]] as const) {
    check()
    expect(screen.getByRole('status')).toHaveTextContent('Review Access-Control-Allow-' + field)
    fireEvent.click(screen.getByRole('checkbox', { name: label }))
    expect(screen.queryByRole('status')).toBeNull()
  }
  check()
  expect(screen.getByRole('status')).toHaveTextContent('All three policy checks passed')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires both the exact origin and credential permission for include mode', () => {
  const report = vi.fn()
  render(<CorsCredentials report={report}/>)
  const check = () => click('Check response exposure')
  check()
  expect(screen.getByRole('status')).toHaveTextContent('Response shared with the page')
  toggle('Fetch credentials include'); check()
  expect(screen.getByRole('status')).toHaveTextContent('Browser withholds the response')
  click('Exact page origin'); check()
  expect(screen.getByRole('status')).toHaveTextContent('Browser withholds the response')
  toggle('Send Access-Control-Allow-Credentials: true'); check()
  expect(screen.getByRole('status')).toHaveTextContent('Response shared with the page')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires early preflight, a matching deployment allowlist, and independent authentication', () => {
  const report = vi.fn()
  render(<CorsRelease report={report}/>)
  const run = () => click('Run browser and server checks')
  run()
  expect(screen.getByText('Authentication rejected OPTIONS')).toBeVisible()
  toggle('Process CORS before requiring a session'); run()
  expect(screen.getByText('Origin denied')).toBeVisible()
  choose('Deployed origin allowlist', 'prod'); run()
  expect(screen.getByText('Review required · no session gate')).toBeVisible()
  toggle('Require authentication on the actual request'); run()
  expect(screen.getByText('401 without session · 200 with session')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Development UI')
  choose('Deployed origin allowlist', 'dev'); run()
  expect(report).toHaveBeenLastCalledWith(true)
})
