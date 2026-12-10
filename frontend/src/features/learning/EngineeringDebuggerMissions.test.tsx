import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { TestEvidencePlate, evidenceSurvivors } from './TestEvidencePlate'
import { CollaboratorLedger } from './CollaboratorLedger'
import { JwtVerificationScope } from './TokenVerificationTrace'
import { IntegrationReadinessBoard } from './IntegrationReadinessBoard'
import { ConfigurationRevisionBench } from './ConfigurationRevisionBench'

const press=(name:string|RegExp)=>fireEvent.click(screen.getByRole('button',{name}))
const status=(text:string)=>expect(screen.getByRole('status')).toHaveTextContent(text)

it('exposes regressions that survive a status-only assertion',()=>{
  expect(evidenceSurvivors([0])).toEqual(['Wrong refusal stage','Unexpected effect'])
  const report=vi.fn()
  render(<TestEvidencePlate report={report}/>)
  press('Run evidence comparison')
  status('Some regressions survived')
  expect(report).not.toHaveBeenLastCalledWith(true)
  press('Reached policy stage')
  press('Protected row count')
  press('Run evidence comparison')
  status('All three regressions are distinguished')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('records registration refusal before encoding and write',()=>{
  render(<CollaboratorLedger report={vi.fn()}/>)
  press('Existing account')
  press('Read collaborator receipt')
  expect(screen.getByText('Encoder skipped')).toBeVisible()
  expect(screen.getByText('Create skipped')).toBeVisible()
  press('All three boundaries')
  status('different call footprint')
  press('Repository only')
  status('refuses before encoding or persistence')
})

it('distinguishes the synthetic JWT context from configured verification',()=>{
  render(<JwtVerificationScope report={vi.fn()}/>)
  press('Specimen S')
  press('Compare reached boundaries')
  expect(screen.getByText('Outside the harness')).toBeVisible()
  status('Signature behavior remains unverified')
  press('Exercise decoder fixture')
  press('Compare reached boundaries')
  expect(screen.getByText('Signature refused')).toBeVisible()
  expect(screen.getByText('Skipped')).toBeVisible()
})

it('requires database properties and migrations independently',()=>{
  const report=vi.fn()
  render(<IntegrationReadinessBoard report={report}/>)
  press('Verify next readiness gate');press('Verify next readiness gate')
  status('points outside its assigned database')
  press('Bind mapped endpoint')
  for(let i=0;i<3;i++)press('Verify next readiness gate')
  status('required schema has not migrated')
  press('Select migrated fixture schema')
  press('Verify next readiness gate');press('Verify next readiness gate')
  status('expected synthetic row')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('forces new regression evidence after changing a proposed revision',()=>{
  const report=vi.fn()
  render(<ConfigurationRevisionBench report={report}/>)
  press('Approved writer')
  expect(screen.getByText('Fixed writer still withheld')).toBeVisible()
  press('Place narrow report rule first');press('Use the exact capability');press('Keep explicit deny fallback')
  press('Approved writer');press('Reader without write');press('Unclassified route')
  expect(report).toHaveBeenLastCalledWith(true)
  press('Keep explicit deny fallback')
  status('0/3')
  expect(screen.getAllByText('Awaiting candidate evidence')).toHaveLength(3)
})
