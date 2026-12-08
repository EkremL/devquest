import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { PersistenceWindow, UserDetailsProjection } from './AccountSnapshot'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))

it('projects the mapped grants and locked state without creating an authenticated result',()=>{
  const report=vi.fn()
  render(<UserDetailsProjection report={report}/>)
  for(const label of ['Active record','Locked record']){
    click(label);click('Read repository')
    click('Copy identity');click('Map and deduplicate grants');click('Map account flags')
    expect(screen.getByText('ROLE_SUPPORT · ticket:read')).toBeVisible()
  }
  expect(screen.getByText('true / false')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Missing record');click('Read repository')
  expect(screen.getByText('UsernameNotFoundException · no row')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('separates lazy failure and diagnostic reasons behind an equivalent public response',()=>{
  const report=vi.fn()
  render(<PersistenceWindow report={report}/>)
  click('Probe active record')
  expect(screen.getByText('Grant read failed after context close')).toBeVisible()
  click('Move grant materialization here')
  expect(screen.queryByText('Grant read failed after context close')).toBeNull()
  click('Probe locked record')
  expect(screen.getByText('LockedException')).toBeVisible()
  expect(screen.getByText('login_failed')).toBeVisible()
  click('Probe missing record')
  expect(screen.getByText('UsernameNotFoundException')).toBeVisible()
  expect(screen.getByText('login_failed')).toBeVisible()
  click('Probe active record')
  expect(report).toHaveBeenLastCalledWith(true)
})
