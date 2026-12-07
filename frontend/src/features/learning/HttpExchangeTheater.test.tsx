import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ExchangeRecorder, ReportRollout, simulateReport } from './HttpExchangeTheater'

const press = (name: RegExp) => fireEvent.click(screen.getByRole('button',{name}))

it('distinguishes absent evidence, rejected evidence, denied permission and accepted reads', () => {
  expect(simulateReport('missing')).toMatchObject({status:401,headers:'WWW-Authenticate: Bearer realm="reports"'})
  expect(simulateReport('retired').headers).toContain('invalid_token')
  expect(simulateReport('writer')).toMatchObject({status:403,note:expect.stringContaining('verifier accepted')})
  expect(simulateReport('reader').status).toBe(200)
  const report=vi.fn()
  render(<ExchangeRecorder report={report}/>)
  for (const label of ['No Authorization','Retired bearer credential','Verified create-only credential','Verified read credential']) {
    fireEvent.click(within(screen.getByRole('group',{name:'Send a fictional request'})).getByRole('button',{name:label}))
  }
  expect(report).toHaveBeenLastCalledWith(true)
  expect(screen.getByRole('status')).toHaveTextContent('policy permitted')
  press(/02.*Retired bearer credential/)
  expect(screen.getByRole('status')).toHaveTextContent('verifier rejected')
})

it('requires correlating both hops and a complete repaired traffic sample', () => {
  const report=vi.fn()
  render(<ReportRollout report={report}/>)
  expect(screen.getByRole('button',{name:/Forward the route/})).toBeDisabled()
  press(/Edge capture/)
  press(/Origin capture/)
  press(/Replace the prompt/)
  press(/^Verified read credential$/)
  expect(screen.getByRole('status')).toHaveTextContent('origin still lacks the bearer field')
  expect(report).not.toHaveBeenCalledWith(true)
  press(/Forward the route/)
  for (const label of [/^No Authorization$/,/^Verified create-only credential$/,/^Verified read credential$/]) press(label)
  expect(screen.getByRole('status')).toHaveTextContent('3 of 3 corrected-route captures')
  expect(report).toHaveBeenLastCalledWith(true)
})
