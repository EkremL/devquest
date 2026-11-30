import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DispatchMatrix, FilterHandoff, FilterOrdering } from './OnceFilterLab'

const click=(name:string)=>fireEvent.click(screen.getByRole('button',{name}))
const toggle=(name:string)=>fireEvent.click(screen.getByRole('checkbox',{name}))
const feedback=()=>within(screen.getByRole('status'))

it('distinguishes dispatch hooks from the exact public route matcher',()=>{
  const report=vi.fn()
  render(<DispatchMatrix report={report}/>)
  const run=()=>click('Run dispatch probe')
  run()
  expect(feedback().getByText('doFilterInternal runs once')).toBeVisible()
  click('ASYNC continuation');run()
  expect(feedback().getByText('Default hook skips ASYNC')).toBeVisible()
  toggle('Opt in through the async dispatch hook');run()
  expect(feedback().getByText('Filter participates in ASYNC')).toBeVisible()
  click('Separate ERROR');run()
  click('Exact public route');run()
  expect(feedback().getByText('Matcher skips the filter')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  click('Near-miss route');run()
  expect(feedback().getByText('Filter handles the request')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('stops failed evidence and distinguishes preservation from duplicate authentication',()=>{
  render(<FilterHandoff report={vi.fn()}/>)
  toggle('Fixture evidence passed verification');click('Run filter handoff')
  expect(feedback().getByText('No chain continuation')).toBeVisible()
  toggle('Fixture evidence passed verification')
  toggle('A trusted mechanism already populated the context');click('Run filter handoff')
  expect(feedback().getByText('Duplicate authentication')).toBeVisible()
  toggle('Require one authentication owner');click('Run filter handoff')
  expect(feedback().getByText('Preserved existing authentication')).toBeVisible()
})

it('requires both correct placement and an early failure owner',()=>{
  const report=vi.fn()
  render(<FilterOrdering report={report}/>)
  click('Check filter placement')
  expect(feedback().getByText('Chain boundary needs repair')).toBeVisible()
  click('Between context and authorization');click('Check filter placement')
  expect(feedback().getByText(/explicit responder/)).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(false)
  toggle('Configure the early authentication failure handler');click('Check filter placement')
  expect(feedback().getByText('Chain boundary verified')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})
