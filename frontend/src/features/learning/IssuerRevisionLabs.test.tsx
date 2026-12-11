import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { GrantTrustChambers, SigningCustodyWorkbench } from './GrantTrustChambers'
import { JwksRotationObservatory, TrustedJwkSelector } from './JwksRotationObservatory'

const press = (...names: string[]) => names.forEach(name => fireEvent.click(screen.getByRole('button', { name })))
const status = (message: RegExp) => expect(screen.getByRole('status')).toHaveTextContent(message)

it('allows one configured issuer without changing the other consumer or the required scope', () => {
  const report = vi.fn()
  render(<GrantTrustChambers report={report} />)
  press('Deliver to Reports'); status(/no approved issuer/)
  press('Bind approved Partner', 'Deliver to Reports', 'Deliver to Archive')
  status(/3\/5 evidence/); expect(report).not.toHaveBeenLastCalledWith(true)
  press('Team Archive', 'Deliver to Reports'); status(/different service/)
  press('Partner status', 'Deliver to Reports'); status(/Authentication passed/)
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes compatible MAC custody from issuer-confined signing', () => {
  const report = vi.fn()
  render(<SigningCustodyWorkbench report={report} />)
  press('Protected signing capability', 'Place at Issuer', 'Shared MAC material', 'Place at Consumer', 'Verify custody arrangement')
  status(/cannot verify/)
  press('Public verification material', 'Place at Consumer', 'Verify custody arrangement'); status(/Signing remains confined/)
  press('Shared MAC material', 'Place at Issuer', 'Shared MAC material', 'Place at Consumer', 'Verify custody arrangement')
  status(/MAC creation capability/)
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps issuer publication, local fetch and grant expiration independent over time', () => {
  const report = vi.fn()
  render(<JwksRotationObservatory report={report} />)
  press('Pause trusted source', 'Verify at Harbor'); status(/using local cache/)
  press('Verify at Depot'); status(/No usable cache/)
  press('Restore trusted source', 'Publish K2', 'Activate K2 signer', 'Probe K2 grant', 'Refresh Depot', 'Verify at Depot')
  status(/using local cache/)
  press('Verify at Harbor'); status(/after approved refresh/)
  expect(report).not.toHaveBeenLastCalledWith(true)
  press(...Array(6).fill('Advance one minute'), 'Retire K1', 'Probe K1 grant', 'Verify at Harbor')
  status(/Grant reached its expiry/)
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps the key identifier fixed while checking issuer and usage independently', () => {
  const report = vi.fn()
  render(<TrustedJwkSelector report={report} />)
  press('Compare to the Reports trust policy'); status(/eligible/)
  press('Separate publication K2', 'Compare to the Reports trust policy'); status(/Candidate held/)
  press('Reports encryption K2', 'Compare to the Reports trust policy')
  expect(report).toHaveBeenLastCalledWith(true)
})
