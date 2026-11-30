import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { StatelessFreshness, StatelessLogout, StatelessTrace } from './StatelessSessionLab'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
const toggle=(name:string)=>fireEvent.click(screen.getByRole('checkbox',{name}))
const feedback=()=>within(screen.getByRole('status'))

it('clears request identity and requires observing independent authentication and session restoration',()=>{
  const report=vi.fn()
  render(<StatelessTrace report={report}/>)
  function sendPair(){click('Send authenticated request 1');click('Send protected request 2')}
  sendPair()
  expect(feedback().getByText('Request 2 has no identity')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  toggle('Provide valid evidence on request 2')
  expect(screen.queryByRole('status')).toBeNull()
  sendPair()
  expect(feedback().getByText('Request 2 authenticated')).toBeVisible()
  toggle('Provide valid evidence on request 2')
  click('Session-backed comparison');sendPair()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes refresh revocation from the exact offline access expiration',()=>{
  const report=vi.fn()
  render(<StatelessLogout report={report}/>)
  expect(screen.getByRole('button',{name:'Inspect access after logout'})).toBeDisabled()
  click('Revoke the refresh grant');click('Inspect access after logout')
  expect(feedback().getByText('Access still accepted after logout')).toBeVisible()
  click('Advance to access expiry')
  expect(feedback().getByText('Access stops at expiry')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires reproducing a stale read and configuring fresh fail-closed access',()=>{
  const report=vi.fn()
  render(<StatelessFreshness report={report}/>)
  click('Run the disabled-account check')
  expect(feedback().getByText('Stale result allowed access')).toBeVisible()
  toggle('Invalidate the cached decision')
  click('Run the disabled-account check')
  expect(report).toHaveBeenLastCalledWith(false)
  toggle('Authoritative store reachable')
  toggle('Block if fresh status is unavailable')
  click('Run the disabled-account check')
  expect(feedback().getByText('Access blocked during outage')).toBeVisible()
  toggle('Authoritative store reachable')
  click('Run the disabled-account check')
  expect(report).toHaveBeenLastCalledWith(true)
})
