import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { CredentialContracts, ErrorCorrelation, ErrorOwner } from './ApiErrorsLab'
import { AccountGate, ContextContinuity } from './PasswordLoginLab'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
const toggle=(name:string)=>fireEvent.click(screen.getByRole('checkbox',{name}))
const result=()=>within(screen.getByRole('status'))

it('records credential and account outcomes independently and clears old feedback',()=>{
  const report=vi.fn()
  render(<AccountGate report={report}/>)
  click('Run authentication decision')
  expect(result().getByText('Authentication accepted')).toBeVisible()
  toggle('Submitted fixture would match the verifier')
  expect(screen.queryByRole('status')).toBeNull()
  click('Run authentication decision')
  expect(result().getByText('Password mismatch')).toBeVisible()
  toggle('Submitted fixture would match the verifier')
  click('Locked account');click('Run authentication decision')
  expect(result().getByText('Locked account rejected')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Disabled account');click('Run authentication decision')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('separates request-local success, saved identity and failed evidence',()=>{
  const report=vi.fn()
  render(<ContextContinuity report={report}/>)
  const advance=()=>{click('Advance request timeline');click('Advance request timeline')}
  advance()
  expect(result().getByText('No identity restored')).toBeVisible()
  toggle('Apply session policy and save the context');advance()
  expect(result().getByText('Identity restored')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  toggle('Manager returns verified identity');advance()
  expect(result().getByText('No identity restored')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('preserves the Basic challenge and public equality across distinct internal reasons',()=>{
  const report=vi.fn()
  render(<CredentialContracts report={report}/>)
  click('Compare selected rejection')
  expect(result().getByText('Credential contract needs repair')).toBeVisible()
  toggle('Use one public credential error');toggle('Preserve the configured Basic challenge')
  const responses=[]
  for(const type of ['Locked account','Wrong credential','Disabled account']){
    click(type);click('Compare selected rejection')
    responses.push(screen.getByLabelText('HTTP credential response').textContent)
  }
  expect(new Set(responses).size).toBe(1)
  expect(responses[0]).toContain('WWW-Authenticate')
  expect(screen.getByLabelText('Restricted diagnostic')).toHaveTextContent('ACCOUNT_DISABLED')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('stops a denied verified request before MVC and requires its own responder',()=>{
  const report=vi.fn()
  render(<ErrorOwner report={report}/>)
  click('Verified caller denied');click('Run handler trace')
  expect(result().getByText('Responder does not own this failure')).toBeVisible()
  expect(screen.getByText('Not entered')).toBeVisible()
  fireEvent.change(screen.getByLabelText('Configured responder'),{target:{value:'Access denied handler'}})
  click('Run handler trace')
  expect(screen.getByText('403 · access denied')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
})

it('rejects an untrusted correlation source even when both sinks receive the same value',()=>{
  const report=vi.fn()
  render(<ErrorCorrelation report={report}/>)
  click('Copy incoming header')
  click('Advance request evidence');click('Advance request evidence')
  expect(result().getByText('Correlation contract failed')).toBeVisible()
  expect(screen.getAllByText('[untrusted input]')).toHaveLength(2)
  expect(report).toHaveBeenLastCalledWith(false)
})
