import { render, fireEvent, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { TrustContinuityTest, TrustRouteAtlas } from './TrustRouteAtlas'

const press=(label:string)=>fireEvent.click(screen.getByRole('button',{name:label}))

it('compares the existing resource path with distinct issuance and audience refusals',()=>{
  const report=vi.fn()
  render(<TrustRouteAtlas report={report}/>)
  press('Sign in')
  for(let hop=0;hop<4;hop++)press('Advance one hop')
  expect(screen.getByRole('status')).toHaveTextContent('New Reports grant delivered')
  press('Pause issuer');press('Advance one hop')
  expect(screen.getByRole('status')).toHaveTextContent('Issuer unavailable')
  press('Read Reports')
  for(let hop=0;hop<3;hop++)press('Advance one hop')
  expect(screen.getByRole('status')).toHaveTextContent('Reports permits the read')
  expect(report).not.toHaveBeenLastCalledWith(true)
  press('Check Archive');press('Advance one hop');press('Advance one hop')
  expect(screen.getByRole('status')).toHaveTextContent('Archive expects its own audience')
  expect(report).toHaveBeenLastCalledWith(true)
  press('Rewind request')
  expect(screen.getByRole('status')).toHaveTextContent('Start with a Reports read')
})

it('requires the outage comparison and three independent controls',()=>{
  const report=vi.fn()
  render(<TrustContinuityTest report={report}/>)
  press('Known Reports owner')
  expect(within(screen.getByRole('list')).getByText(/Introspection unavailable/)).toBeVisible()
  press('Local verification');press('Known Reports owner');press('Different record owner');press('Archive recipient')
  expect(report).not.toHaveBeenLastCalledWith(true)
  press('New sign-in')
  expect(screen.getByRole('status')).toHaveTextContent('4/4 control results')
  expect(report).toHaveBeenLastCalledWith(true)
  press('Restore issuer')
  expect(screen.getByRole('status')).toHaveTextContent('0/4 control results')
})
