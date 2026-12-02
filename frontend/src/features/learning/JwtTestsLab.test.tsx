import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { BearerFixtureTrace, JwtAuthorityEvidence, JwtClaimMatrix } from './JwtTestsLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

it('locates the separate resolver, parser, signature and accepted outcomes', () => {
  const report = vi.fn()
  render(<BearerFixtureTrace report={report}/>)
  for (const [name, steps, outcome] of [
    ['No Authorization header',1,'No bearer candidate'],
    ['Unsupported authorization scheme',1,'Scheme ignored by bearer resolver'],
    ['Unparseable bearer fixture',2,'Decoder rejected structure'],
    ['Signature check fails',3,'Verifier rejected fixture'],
    ['Accepted fixture',4,'Authentication established'],
  ] as const) {
    click(name)
    expect(screen.queryByRole('status')).toBeNull()
    for(let step=0;step<steps;step++) click('Advance bearer trace')
    expect(screen.getByRole('status')).toHaveTextContent(outcome)
  }
  expect(report).toHaveBeenLastCalledWith(true)
})

it('makes distinct expiry and activation equality outcomes observable', () => {
  const report = vi.fn()
  render(<JwtClaimMatrix report={report}/>)
  click('Run claim matrix')
  expect(screen.getByRole('status')).toHaveTextContent('coverage incomplete')
  screen.getAllByRole('checkbox').forEach(control=>fireEvent.click(control))
  click('Run claim matrix')
  expect(screen.getByText('Rejected · strict expiry')).toBeVisible()
  expect(screen.getByText('Accepted · activation reached')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('denies an accepted fixture without matching authority and supports deliberate mapping', () => {
  const report = vi.fn()
  render(<JwtAuthorityEvidence report={report}/>)
  click('Evaluate mapped authority')
  expect(screen.getByRole('status')).toHaveTextContent('Required authority present')
  click('scope contains reports.read');click('Evaluate mapped authority')
  expect(screen.getByText('Denied · HTTP 403')).toBeVisible()
  click('permissions contains reports.write');click('Evaluate mapped authority')
  expect(screen.getByText('None')).toBeVisible()
  fireEvent.click(screen.getByRole('checkbox'))
  click('Evaluate mapped authority')
  expect(screen.getByRole('status')).toHaveTextContent('Required authority present')
  expect(report).toHaveBeenLastCalledWith(true)
})
