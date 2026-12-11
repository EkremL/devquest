import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { TrustDispatchRoom, TrustEvidenceWiring } from './TrustDispatchRoom'

const press = (...names: string[]) => names.forEach(name => fireEvent.click(screen.getByRole('button', { name })))
const result = () => screen.getByRole('status')

it('resolves pending communication from current actor state and waits for four independent receipts', () => {
  const report = vi.fn()
  render(<TrustDispatchRoom report={report} />)
  press('Request sign-in', 'Step handoff', 'Step handoff', 'Disconnect issuer', 'Step handoff')
  expect(result()).toHaveTextContent(/offline before issuance/i)
  press('Pin selected receipt', 'Read Reports', ...Array(4).fill('Step handoff'))
  expect(result()).toHaveTextContent(/allows the owner/)
  press('Pin selected receipt', 'Inspect Reports', 'Use live introspection', 'Read Reports', ...Array(4).fill('Step handoff'))
  expect(result()).toHaveTextContent(/introspection is unavailable/i)
  press('Pin selected receipt')
  expect(report).not.toHaveBeenLastCalledWith(true)
  press('Request Archive', ...Array(3).fill('Step handoff'))
  expect(result()).toHaveTextContent(/Archive refuses/)
  press('Pin selected receipt')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('checks expiration while a request is pending and keeps refused evidence out of a record decision', () => {
  render(<TrustDispatchRoom report={vi.fn()} />)
  press('Read Reports', ...Array(2).fill('Step handoff'), 'Inspect Console', ...Array(4).fill('Advance one minute'), 'Step handoff')
  expect(result()).toHaveTextContent(/expired/)
  expect(screen.getByRole('button', { name: 'Step handoff' })).toBeDisabled()
})

it('accepts authoritative evidence only at the correct boundary', () => {
  const report = vi.fn()
  render(<TrustEvidenceWiring report={report} />)
  press('Peer attestation', 'Bind Record permission')
  expect(result()).toHaveTextContent(/cannot answer/)
  press('Bind Peer identity', 'Verified Reports grant', 'Bind Caller and audience', 'Current Reports relation', 'Bind Record permission')
  expect(result()).toHaveTextContent('3/3 decisions wired')
  expect(report).toHaveBeenLastCalledWith(true)
})
