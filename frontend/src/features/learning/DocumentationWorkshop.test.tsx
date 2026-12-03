import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ApiContractWorkshop, DocumentationPreview } from './DocumentationWorkshop'

it('uses the documented 401 challenge, 403 denial, and authorized exchange', () => {
  const report=vi.fn()
  render(<ApiContractWorkshop report={report}/>)
  const choose=(fixture:string,status:string)=>{
    fireEvent.click(screen.getByRole('button',{name:fixture}))
    fireEvent.change(screen.getByRole('combobox',{name:'Documented status'}),{target:{value:status}})
    fireEvent.click(screen.getByRole('button',{name:'Review HTTP example'}))
  }
  choose('Missing credential','403')
  expect(screen.getByRole('status')).toHaveTextContent('Example contradicts')
  choose('Missing credential','401')
  expect(screen.getByRole('status')).toHaveTextContent('Bearer challenge')
  choose('Authenticated non-owner','403')
  expect(screen.getByRole('status')).toHaveTextContent('no report body')
  choose('Authenticated owner','200')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires all four evidence-backed statements in the preview', () => {
  const report=vi.fn()
  render(<DocumentationPreview report={report}/>)
  const run=()=>fireEvent.click(screen.getByRole('button',{name:'Check documentation package'}))
  run()
  expect(report).toHaveBeenLastCalledWith(false)
  for(const [name,value] of [
    ['Setup order','Provision ignored local variables, verify PostgreSQL, migrate, then start the API'],
    ['Regression evidence','Record unit and PostgreSQL integration results separately'],
    ['Known limitation','Provider outage and cache expiry have not been exercised'],
    ['Future improvement','Schedule an isolated warm and cold cache exercise'],
  ]) fireEvent.change(screen.getByRole('combobox',{name}),{target:{value}})
  run()
  expect(screen.getByRole('status')).toHaveTextContent('Documentation package verified')
  expect(report).toHaveBeenLastCalledWith(true)
})
