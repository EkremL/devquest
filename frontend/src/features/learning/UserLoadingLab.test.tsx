import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { AuthorityProjection, DetachedProjection, LoadedStatus, LookupFailures } from './UserLoadingLab'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
const toggle=(name:string)=>fireEvent.click(screen.getByRole('checkbox',{name}))

it('passes the exact authority checks through either supported membership path',()=>{
  const report=vi.fn()
  render(<AuthorityProjection report={report}/>)
  click('Evaluate authority checks')
  expect(screen.getByText('Authority checks failed')).toBeVisible()
  toggle('Prefix role codes with ROLE_');toggle('Preserve the exact permission code')
  expect(screen.queryByRole('status')).toBeNull()
  click('Evaluate authority checks')
  expect(report).toHaveBeenLastCalledWith(false)
  toggle('Include Reviewer membership');click('Evaluate authority checks')
  expect(screen.getByText('Both authority checks passed')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires corrected positive predicates for all account fixtures',()=>{
  const report=vi.fn()
  render(<LoadedStatus report={report}/>)
  click('Evaluate account predicates')
  expect(screen.getByText('Account predicates pass')).toBeVisible()
  toggle('Map nonLocked as !locked');click('Evaluate account predicates')
  expect(screen.getByText('Account predicates reject')).toBeVisible()
  click('Disabled account');click('Evaluate account predicates')
  expect(report).toHaveBeenLastCalledWith(false)
  click('Active account');click('Evaluate account predicates')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps distinct internal categories when both public failures are aligned',()=>{
  const report=vi.fn()
  render(<LookupFailures report={report}/>)
  click('Inspect failure response')
  expect(screen.getByText('404 · account unavailable')).toBeVisible()
  toggle('Use the uniform public failure handler');click('Inspect failure response')
  expect(screen.getByText('Lookup miss')).toBeVisible()
  click('Known account, wrong evidence');click('Inspect failure response')
  expect(screen.getByText('Verification mismatch')).toBeVisible()
  expect(screen.getByText('401 · sign-in failed')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires materialization and a public failure contract as well as fetching',()=>{
  const report=vi.fn()
  render(<DetachedProjection report={report}/>)
  toggle('Fetch roles and permissions'); click('Verify loader release')
  expect(screen.getByText('Loader release blocked')).toBeVisible()
  toggle('Copy authority strings before return'); click('Verify loader release')
  expect(screen.getByText('Detached access passed')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  toggle('Keep the neutral failure mapping');click('Verify loader release')
  expect(screen.getByText('Loader release verified')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})
