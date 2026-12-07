import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { evaluateExport, ExportReach, ExportRehearsal } from './ExportPerimeter'

const press = (label: RegExp) => fireEvent.click(screen.getByRole('button', { name: label }))
const status = () => screen.getByRole('status')

it('requires both North operations and removes unnecessary reach', () => {
  const report = vi.fn()
  render(<ExportReach report={report}/>)
  press(/North job status/)
  press(/South export file/)
  press(/Public share link/)
  expect(status()).toHaveTextContent('lost access to North job status')
  expect(report).toHaveBeenLastCalledWith(false)
  press(/North job status/)
  expect(status()).toHaveTextContent('Minimum access confirmed')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires both the service check and an independent storage check', () => {
  const settings = { scope:false, defaults:true, outage:true, storage:true }
  expect(evaluateExport('storage',settings).expected).toBe(true)
  expect(evaluateExport('south',settings)).toMatchObject({stage:'Storage',expected:false})
  expect(evaluateExport('south',{...settings,scope:true})).toMatchObject({stage:'Service',expected:true})
})

it('invalidates release receipts when the configuration changes and checks all five probes', () => {
  const report = vi.fn()
  render(<ExportRehearsal report={report}/>)
  press(/Membership timeout/)
  expect(status()).toHaveTextContent('North stream opened')
  for (const label of [/Compare stored tenant/,/Deny unmatched/,/Close on lookup failure/,/Scope storage independently/]) press(label)
  expect(status()).not.toHaveTextContent('North stream opened')
  for (const label of [/North download/,/South download/,/Unmatched publish/,/Membership timeout/,/Storage-only/]) press(label)
  expect(status()).toHaveTextContent('5 of 5 guarantees verified')
  expect(report).toHaveBeenLastCalledWith(true)
  press(/Deny unmatched/)
  expect(status()).toHaveTextContent('0 of 5 guarantees verified')
})
