import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { IssuanceClaims, TokenResponse } from './AccessIssuanceLab'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
const toggle=(name:string)=>fireEvent.click(screen.getByRole('checkbox',{name}))

it('rejects invalid lifetimes and requires verified subject ownership',()=>{
  const report=vi.fn()
  render(<IssuanceClaims report={report}/>)
  click('Check signing inputs')
  expect(screen.getByText(/lifetime is outside/)).toBeVisible()
  click('60-second lifetime')
  expect(screen.queryByRole('status')).toBeNull()
  click('Check signing inputs')
  expect(screen.getByText(/no verified source/)).toBeVisible()
  toggle('Derive subject from verified account');click('Check signing inputs')
  expect(screen.getByLabelText('Candidate claims')).toHaveTextContent('"exp": 160')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires both an allowlisted response and a no-store directive',()=>{
  const report=vi.fn()
  render(<TokenResponse report={report}/>)
  toggle('Project only documented bearer response fields');click('Check response contract')
  expect(report).toHaveBeenLastCalledWith(false)
  expect(screen.getByLabelText('Token response preview')).not.toHaveTextContent('internalNote')
  toggle('Add a no-store cache directive');click('Check response contract')
  expect(within(screen.getByRole('status')).getByText('Bearer response contract verified')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})
