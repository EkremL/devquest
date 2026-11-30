import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ResourceConverter, ResourceWire, ResourceWiring } from './ResourceServerLab'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
const toggle=(name:string)=>fireEvent.click(screen.getByRole('checkbox',{name}))
const feedback=()=>within(screen.getByRole('status'))

it('requires dependencies, a selected chain and a trusted decoder together',()=>{
  const report=vi.fn()
  render(<ResourceWiring report={report}/>)
  toggle('Include the Resource Server starter');toggle('Configure trusted issuer keys and decoder')
  click('Probe the selected chain')
  expect(feedback().getByText('Resource chain incomplete')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  toggle('Select the bearer-enabled security chain')
  expect(screen.queryByRole('status')).toBeNull()
  click('Probe the selected chain')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('detects and repairs a converter and route vocabulary mismatch',()=>{
  const report=vi.fn()
  render(<ResourceConverter report={report}/>)
  click('Compare authority contract')
  expect(feedback().getByText('Authority contract matched')).toBeVisible()
  click('Configured permissions');click('Compare authority contract')
  expect(feedback().getByText('Authority name rejected')).toBeVisible()
  toggle('Route requires the SCOPE_ vocabulary');click('Compare authority contract')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('makes expired evidence reject only when the modeled override preserves timestamps',()=>{
  render(<ResourceWire report={vi.fn()}/>)
  click('Expired with matching audience');click('Send fixture through policy')
  expect(feedback().getByText('Validation policy incomplete')).toBeVisible()
  toggle('Compose required validators');click('Send fixture through policy')
  expect(screen.getByLabelText('Modeled resource response')).toHaveTextContent('401 · invalid_token')
})
