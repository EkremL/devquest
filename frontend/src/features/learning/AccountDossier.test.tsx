import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { MembershipDossier, ProfileContractReview } from './AccountDossier'

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', {name}))

it('keeps a grant via a redundant path and a shared grant for the other account',()=>{
  const report=vi.fn()
  render(<MembershipDossier report={report}/>)
  click('Remove Support membership')
  expect(screen.getByRole('status')).toHaveTextContent('1 of 3')
  click('Remove Observer membership')
  expect(screen.getByText('∅ · no grants')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  click(/Ren Shah/)
  expect(screen.getByRole('status')).toHaveTextContent('Ren’s Support link still reaches')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('only copies a new storage field to the broad projection and verifies both references',()=>{
  const report=vi.fn()
  render(<ProfileContractReview report={report}/>)
  click('Apply recoveryRef column')
  const body=screen.getByLabelText('Public profile fields')
  expect(body).toHaveTextContent('recoveryRef')
  click('Compare response contract')
  for(const field of ['verifier','locked','recoveryRef']) fireEvent.click(screen.getByRole('checkbox',{name:new RegExp(field)}))
  click('Compare response contract')
  expect(body).not.toHaveTextContent('recoveryRef')
  expect(body).toHaveTextContent('displayName')
  const writes=within(screen.getByRole('group',{name:'Membership constraint rehearsal'}))
  fireEvent.click(writes.getByRole('button',{name:'Insert Iris → missing role'}))
  expect(screen.getByRole('status')).toHaveTextContent('Rejected by the role foreign key')
  expect(report).toHaveBeenLastCalledWith(false)
  fireEvent.click(writes.getByRole('button',{name:'Insert Ren → Support'}))
  expect(report).toHaveBeenLastCalledWith(true)
})
