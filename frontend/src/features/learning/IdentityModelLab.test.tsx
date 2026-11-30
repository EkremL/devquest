import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ConstraintProbe, IdentityGraph, IdentityReview, MembershipTrace } from './IdentityModelLab'

it('requires inspection of each link before completing the account graph',()=>{
  const report=vi.fn()
  render(<IdentityGraph report={report}/>)
  for(const label of [/Account #7/,/Membership/,/Role #12/]){
    fireEvent.click(screen.getByRole('button',{name:label}))
    expect(report).toHaveBeenLastCalledWith(false)
  }
  fireEvent.click(screen.getByRole('button',{name:/Permission/}))
  expect(screen.getByText('4 of 4 records inspected')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('retains a permission reached through another role and clears replaced feedback',()=>{
  const report=vi.fn()
  render(<MembershipTrace report={report}/>)
  const resolve=screen.getByRole('button',{name:'Resolve effective permissions'})
  fireEvent.click(resolve)
  expect(screen.getByText(/Two paths lead/)).toBeVisible()
  fireEvent.click(screen.getByRole('checkbox',{name:/Reviewer/}))
  expect(screen.queryByRole('status')).toBeNull()
  fireEvent.click(resolve)
  expect(screen.getByText(/still grants ticket:read/)).toBeVisible()
  fireEvent.click(screen.getByRole('checkbox',{name:/Support/}))
  fireEvent.click(resolve)
  expect(screen.getByText('No effective permissions')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes duplicate and foreign-key failures',()=>{
  const report=vi.fn()
  render(<ConstraintProbe report={report}/>)
  const advance=screen.getByRole('button',{name:'Advance write'})
  const run=()=>{for(let i=0;i<3;i++) fireEvent.click(advance)}
  run()
  expect(screen.getByText(/23505 after first commit/)).toBeVisible()
  fireEvent.click(screen.getByRole('button',{name:'Missing role'}))
  expect(screen.queryByRole('status')).toBeNull()
  run()
  expect(screen.getByText(/23503 missing parent/)).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  fireEvent.click(screen.getByRole('button',{name:'Duplicate membership'}))
  run()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires all three independent repairs and projects only public fields',()=>{
  const report=vi.fn()
  render(<IdentityReview report={report}/>)
  const verify=screen.getByRole('button',{name:'Run identity contract checks'})
  fireEvent.click(verify)
  expect(screen.getByText('Identity contract needs repair')).toBeVisible()
  fireEvent.change(screen.getByLabelText('Identifier contract'),{target:{value:'canonical'}})
  fireEvent.change(screen.getByLabelText('Locked fixture handling'),{target:{value:'mapped'}})
  fireEvent.click(verify)
  expect(report).toHaveBeenLastCalledWith(false)
  fireEvent.change(screen.getByLabelText('Response shape'),{target:{value:'profile'}})
  fireEvent.click(verify)
  expect(screen.getByLabelText('Public response fields')).not.toHaveTextContent(/verifier|locked/)
  expect(report).toHaveBeenLastCalledWith(true)
})
