import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { StoredVerifierBench, VerifierRolloutBench } from './CredentialBench'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))

it('records both stored verifiers and clears the receipt on candidate change',()=>{
  const report=vi.fn()
  render(<StoredVerifierBench report={report}/>)
  click('Check record 1')
  click('Check record 2')
  expect(screen.getAllByText('Match confirmed')).toHaveLength(2)
  click('Different fixture')
  expect(screen.queryByText('Match confirmed')).toBeNull()
  click('Check record 2')
  click('Check record 1')
  expect(screen.getAllByText('Mismatch')).toHaveLength(2)
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires both write outcomes, UTF-8 lengths and a fitting budget',()=>{
  const report=vi.fn()
  render(<VerifierRolloutBench report={report}/>)
  click('36 × é')
  click('37 × é')
  expect(screen.getByText(/74 bytes/)).toBeVisible()
  click('Stage verified upgrade')
  click('Commit concurrent reset')
  click('Apply conditional update')
  expect(screen.getByRole('status')).toHaveTextContent('Zero rows updated')
  click('Replay write race')
  click('Stage verified upgrade')
  click('Apply conditional update')
  expect(screen.getByRole('status')).toHaveTextContent('One row updated')
  expect(report).toHaveBeenLastCalledWith(false)
  fireEvent.change(screen.getByRole('slider'),{target:{value:5}})
  expect(screen.getByText('Memory limit exceeded.')).toBeVisible()
  fireEvent.change(screen.getByRole('slider'),{target:{value:4}})
  expect(report).toHaveBeenLastCalledWith(true)
})
