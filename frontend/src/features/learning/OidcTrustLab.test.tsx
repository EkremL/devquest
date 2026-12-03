import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { OidcTokenRouter, OidcValidationBench, OidcIdentityReview } from './OidcTrustLab'

const click = (name:string) => fireEvent.click(screen.getByRole('button',{name}))
const choose = (name:RegExp) => fireEvent.click(screen.getByRole('checkbox',{name}))

it('requires all four token and recipient comparisons', () => {
  const report=vi.fn()
  render(<OidcTokenRouter report={report}/>)
  click('Route fixture token')
  expect(screen.getByRole('status')).toHaveTextContent('Identity evidence delivered')
  click('Reports API')
  click('Route fixture token')
  expect(screen.getByRole('status')).toHaveTextContent('Token purpose rejected')
  click('Opaque access token')
  click('Route fixture token')
  expect(screen.getByRole('status')).toHaveTextContent('Access evidence delivered')
  click('Relying party')
  click('Route fixture token')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('blocks nonce mismatch independently of signature, and clears stale results', () => {
  render(<OidcValidationBench report={vi.fn()}/>)
  click('Nonce mismatch')
  click('Validate identity fixture')
  expect(screen.getByRole('status')).toHaveTextContent('Authentication transaction rejected')
  click('Signature invalid')
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  click('Validate identity fixture')
  expect(screen.getByRole('status')).toHaveTextContent('Signature rejected')
})

it('separates login, UserInfo subject matching, and record policy', () => {
  const report=vi.fn()
  render(<OidcIdentityReview report={report}/>)
  click('Run relying-party review')
  expect(screen.getByRole('status')).toHaveTextContent('Login evidence missing')
  choose(/Require validated/)
  click('Run relying-party review')
  expect(screen.getByRole('status')).toHaveTextContent('Login verified, API denied')
  choose(/owns the current/)
  click('Run relying-party review')
  expect(screen.getByRole('status')).toHaveTextContent('Login and authorized read verified')
  choose(/UserInfo subject/)
  click('Run relying-party review')
  expect(screen.getByRole('status')).toHaveTextContent('UserInfo claims discarded')
  expect(report).toHaveBeenLastCalledWith(true)
})
