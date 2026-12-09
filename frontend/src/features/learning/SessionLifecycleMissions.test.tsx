import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { SessionContinuityInstrument } from './SessionContinuityInstrument'
import { RefreshRetentionTray } from './RefreshRecordCutaway'
import { RotationScheduleLab } from './RotationScheduleLab'
import { LogoutDisassembly, ResourceRevocationDecision } from './LogoutDisassembly'
import { DeviceAdmissionBoard, DeviceSessionArena } from './DeviceSessionArena'

const press=(name:string|RegExp)=>fireEvent.click(screen.getByRole('button',{name}))
const status=(message:string)=>expect(screen.getByRole('status')).toHaveTextContent(message)

it('exercises expired access, fresh issuance and the exact hard renewal deadline independently',()=>{
  const report=vi.fn()
  render(<SessionContinuityInstrument report={report}/>)
  const at=(value:number)=>fireEvent.change(screen.getByRole('slider'),{target:{value}})
  press('Inspect resource access');status('Resource accepts')
  at(4);press('Inspect resource access');status('refuses access')
  press('Request renewal at issuer');status('fresh access through t=8')
  at(10);press('Request renewal at issuer');status('fresh sign-in is required')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('withholds deletion of a linked record and removes one unlinked record only after retention',()=>{
  const report=vi.fn()
  render(<RefreshRetentionTray report={report}/>)
  for(const row of [/^A-04/,/^A-09/,/^B-11/,/^B-16/])press(row)
  press('Select A-09 for cleanup');press('Validate and apply retention');status('Cleanup withheld')
  press('Select A-09 for cleanup');press('Select B-11 for cleanup');press('Validate and apply retention')
  status('Only B-11 was removed')
  expect(screen.getByRole('button',{name:/^A-09/})).toBeEnabled()
  expect(screen.getByRole('button',{name:/^B-11/})).toBeDisabled()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('accepts one committed successor in both competing observation orders',()=>{
  const report=vi.fn()
  render(<RotationScheduleLab report={report}/>)
  expect(screen.getByRole('button',{name:'Resolve North write'})).toBeDisabled()
  press('Observe as North');press('Observe as South');press('Resolve North write');press('Resolve South write')
  status('One committed successor. No eligible write.')
  expect(report).toHaveBeenLastCalledWith(false)
  press('Rewind both workers')
  press('Observe as South');press('Observe as North');press('Resolve South write');press('Resolve North write')
  status('One committed successor. No eligible write.')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('observes independent browser, server, renewal and access cleanup results',()=>{
  const report=vi.fn()
  render(<LogoutDisassembly report={report}/>)
  const compare=()=>press('Compare the four effects')
  press('Clear browser reference');compare();expect(screen.getByText('Session valid')).toBeVisible()
  press('Restore fixture parts');press('Invalidate server session');compare();expect(screen.getByText('Cookie kept')).toBeVisible()
  press('Withdraw issuer renewal');compare();status('Local API access is still within')
  press('Reach exact access expiry');compare();status('Local API access is expired')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires an independent positive online control, current refusal and dependency outage',()=>{
  const report=vi.fn()
  render(<ResourceRevocationDecision report={report}/>)
  const probe=()=>press('Probe the sensitive operation')
  press('Consult current deny list');probe();status('remains accepted')
  press('Withdraw access reference');probe();status('deny list refused')
  press('List service available');probe();status('operation is withheld')
  press('Use local validation');probe();status('remains accepted')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('shares the desktop grant across tabs and preserves an independent device',()=>{
  const report=vi.fn()
  render(<DeviceSessionArena report={report}/>)
  press('Close Work tab');press(/^Review tab/);status('Grant D is active')
  press('Withdraw Grant D');press(/^Review tab/);status('Grant D is revoked')
  press('Rename Phone label');press(/^Phone view/);status('Grant P is active')
  press('Reopen Work tab');press(/^Work tab/);status('Grant D is revoked')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('checks cap and owner scope before admitting a replacement device',()=>{
  const report=vi.fn()
  render(<DeviceAdmissionBoard report={report}/>)
  press('Request Laptop admission');status('refused at capacity')
  press('Check unrelated account scope');status('Nothing changed')
  press('Withdraw Tablet');status('owner’s tablet')
  press('Request Laptop admission');status('Laptop admitted')
  press('Inspect Phone');status('Phone grant remains active')
  expect(report).toHaveBeenLastCalledWith(true)
})
