import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { evaluateRequestFixture, MethodOverlay, RequestContractDiff, RequestSwitchyard } from './RequestSwitchyard'

it('selects the first matching rule independently from the authority decision', () => {
  const queue = {method:'GET',path:'/work/manage',caller:'Manager'} as const
  expect(evaluateRequestFixture(queue,false)).toEqual({winner:'read',allowed:false})
  expect(evaluateRequestFixture(queue,true)).toEqual({winner:'manage',allowed:true})
  expect(evaluateRequestFixture({...queue,caller:'Reader'},false)).toEqual({winner:'read',allowed:true})
  expect(evaluateRequestFixture({...queue,caller:'Reader'},true)).toEqual({winner:'manage',allowed:false})
  expect(evaluateRequestFixture({...queue,path:'/work/items',method:'DELETE'},true)).toEqual({winner:'fallback',allowed:false})
  expect(evaluateRequestFixture({...queue,path:'/workbench',caller:'Reader'},true)).toEqual({winner:'fallback',allowed:false})
  expect(evaluateRequestFixture({...queue,path:'/status',caller:'Visitor'},true)).toEqual({winner:'status',allowed:true})
  expect(evaluateRequestFixture({...queue,path:'/account',caller:'Visitor'},true)).toEqual({winner:'account',allowed:false})
  expect(evaluateRequestFixture({...queue,path:'/admin'},true)).toEqual({winner:'admin',allowed:false})
})

function press(name: string | RegExp) { fireEvent.click(screen.getByRole('button',{name})) }

it('requires observed positive and negative controls around the actual reorder', () => {
  const report=vi.fn()
  render(<RequestSwitchyard report={report}/>)
  press(/^Manager · queue/)
  expect(screen.getByRole('status')).toHaveTextContent('Denied')
  expect(screen.getByText('Skipped after match')).toBeVisible()
  press(/^Reader · queue/)
  expect(screen.getByRole('status')).toHaveTextContent('Permitted')
  press('Move management rule first')
  expect(screen.getByRole('status')).toHaveTextContent('Denied')
  press(/^Manager · queue/)
  expect(report).toHaveBeenLastCalledWith(false)
  press(/^Reader · items/)
  expect(report).toHaveBeenLastCalledWith(true)
})

it('does not count an untested method or a previously observed shipped case as candidate evidence', () => {
  const report=vi.fn()
  const method=render(<MethodOverlay report={report}/>)
  press('GET');press('PATCH')
  expect(screen.getByRole('status')).toHaveTextContent('PATCH as Reader: denied')
  press('Switch to Editor')
  expect(screen.getByRole('status')).toHaveTextContent('PATCH as Editor: permitted')
  press('DELETE')
  expect(report).toHaveBeenLastCalledWith(true)
  method.unmount()
  render(<RequestContractDiff report={report}/>)
  press('Management queue')
  expect(screen.getByRole('status')).toHaveTextContent('expected permit · observed deny')
  press('Apply candidate rule order')
  expect(screen.getByText('0 / 8 candidate cases verified')).toBeVisible()
  for(const name of ['Public liveness','Anonymous account','Management queue','Ordinary reader at queue','Read-only edit',
    'Approved editor','Manager at admin entrance','Unlisted method'])press(name)
  expect(report).toHaveBeenLastCalledWith(true)
})
