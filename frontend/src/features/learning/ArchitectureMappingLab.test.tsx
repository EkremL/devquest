import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { ArchitectureEvidenceDesk, WorkplaceDecisionTrace } from './ArchitectureMappingLab'

const run = (name:string) => fireEvent.click(screen.getByRole('button',{name}))

it('requires documented responsibilities and an explicitly unknown implementation', () => {
  const report=vi.fn()
  render(<ArchitectureEvidenceDesk report={report}/>)
  const classification=screen.getByRole('combobox',{name:'Evidence classification'})
  const select=(value:string)=>fireEvent.change(classification,{target:{value}})
  select('confirmed')
  run('Record evidence conclusion')
  run('Issuance record')
  select('confirmed')
  run('Record evidence conclusion')
  run('Header summary')
  select('confirmed')
  run('Record evidence conclusion')
  expect(screen.getByRole('status')).toHaveTextContent('Classification needs revision')
  expect(report).toHaveBeenLastCalledWith(false)
  select('unknown')
  run('Record evidence conclusion')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('keeps an authorized route distinct from ownership and protected effects', () => {
  render(<WorkplaceDecisionTrace report={vi.fn()}/>)
  run('Verified caller, other owner')
  for(let i=0;i<4;i++) run('Advance observed request')
  expect(screen.getByRole('status')).toHaveTextContent('Reports denied the record')
  expect(screen.queryByText('Authorized read recorded')).not.toBeInTheDocument()
  run('Verified caller owns record')
  for(let i=0;i<5;i++) run('Advance observed request')
  expect(screen.getByText('Authorized read recorded')).toBeInTheDocument()
})
