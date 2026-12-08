import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ExportBoundaryRehearsal, RequestBoundary, decideExport } from './ExecutionBoundary'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))

it('stops denied browser requests before MVC and requires an observed continuation',()=>{
  const report=vi.fn()
  render(<RequestBoundary report={report}/>)
  for(const fixture of ['Anonymous GET','Verified viewer GET','Verified export POST without CSRF']){
    click(fixture)
    click('Advance request')
    click('Advance request')
    expect(screen.getByText('DispatcherServlet').closest('li')).toHaveTextContent('Skipped')
  }
  expect(report).not.toHaveBeenCalledWith(true)
  click('Verified export GET')
  for(let i=0;i<4;i++)click('Advance request')
  expect(screen.getByRole('status')).toHaveTextContent('Export available')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires evidence from both call paths and checks stored scope rather than entry',()=>{
  const report=vi.fn()
  expect(decideExport('service','south',true).allowed).toBe(false)
  render(<ExportBoundaryRehearsal report={report}/>)
  const probe=(entry:string,label:string)=>fireEvent.click(within(screen.getByRole('region',{name:entry})).getByRole('button',{name:label}))
  probe('Internal service entry','South export')
  expect(screen.getByRole('status')).toHaveTextContent('Data returned')
  fireEvent.click(screen.getByRole('button',{name:/Enforce stored workspace/}))
  for(const entry of ['Internal service entry','HTTP controller']) {
    probe(entry,'North export')
    probe(entry,'South export')
  }
  expect(screen.getByRole('status')).toHaveTextContent('4 of 4 corrected paths')
  expect(report).toHaveBeenLastCalledWith(true)
})
