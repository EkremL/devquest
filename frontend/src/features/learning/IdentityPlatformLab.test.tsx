import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { AccountLifecycleBench, AuthenticationPolicyBench, IdentityPlatformExplorer } from './IdentityPlatformLab'

const click = (name:string) => fireEvent.click(screen.getByRole('button',{name}))
const check = (name:RegExp) => fireEvent.click(screen.getByRole('checkbox',{name}))

it('separates membership, session termination and offline token expiry', () => {
  const report=vi.fn()
  render(<AccountLifecycleBench report={report}/>)
  click('Create pending account')
  click('Activate and sign in')
  click('Remove report membership')
  expect(screen.getByText(/Reports denies current permission/)).toBeInTheDocument()
  click('Disable account')
  expect(screen.getByText('Ended by this fixture policy')).toBeInTheDocument()
  expect(screen.getByText('May still verify locally before expiry')).toBeInTheDocument()
  click('Retire after acceptance window')
  expect(screen.getByText('Previously issued grant expired')).toBeInTheDocument()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('withholds new identity for unsupported linking and required directory failure', () => {
  render(<IdentityPlatformExplorer report={vi.fn()}/>)
  click('Unlinked profile with same email')
  click('Resolve identity source')
  expect(screen.getByRole('status')).toHaveTextContent('Account linking withheld')
  click('Required directory unavailable')
  click('Resolve identity source')
  expect(screen.getByRole('status')).toHaveTextContent('New login withheld')
})

it('requires separate evidence for privileged factor enrollment and recovery', () => {
  const report=vi.fn()
  render(<AuthenticationPolicyBench report={report}/>)
  check(/Screen new passwords/)
  click('Evaluate authentication policy')
  expect(screen.getByRole('status')).toHaveTextContent('Staff policy verified')
  click('Privileged administrator')
  click('Evaluate authentication policy')
  expect(screen.getByRole('status')).toHaveTextContent('Administrator factor missing')
  check(/Enroll an approved/)
  click('Evaluate authentication policy')
  expect(screen.getByRole('status')).toHaveTextContent('Recovery policy unresolved')
  check(/Verify recovery/)
  click('Evaluate authentication policy')
  expect(screen.getByRole('status')).toHaveTextContent('Administrator policy verified')
  expect(report).toHaveBeenLastCalledWith(true)
})
