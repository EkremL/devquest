
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { EvidenceDiary, ReferenceRail } from './RepositoryPress'

const click=(name:string|RegExp)=>fireEvent.click(screen.getByRole('button',{name}))

describe('repository workshop',()=>{
  it('requires both current observations and the earlier boundary failure',()=>{
    const report=vi.fn()
    render(<EvidenceDiary report={report}/>)
    click('Exercise approved request')
    click('Exercise anonymous request')
    click('Record a protected route change')
    click('Bind observations to the lesson note')
    expect(report).toHaveBeenLastCalledWith(false)
    click('Exercise approved request')
    click('Exercise anonymous request')
    click('Bind observations to the lesson note')
    expect(report).toHaveBeenLastCalledWith(true)
  })
  it('keeps a local tag separate from the branch push and rejects an unverified milestone',()=>{
    const report=vi.fn()
    render(<ReferenceRail report={report}/>)
    click('Tag selected commit')
    click('Commit next change')
    click('Commit next change')
    click('Push main')
    click('Publish milestone tag')
    expect(screen.getByRole('status')).toHaveTextContent('points to r2')
    click('Tag selected commit')
    click('Publish milestone tag')
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
