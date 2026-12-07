import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { IncidentTimeline, ReopeningReview, checkReopening } from './AuthenticationIncidentDesk'

const click=(name:string|RegExp)=>fireEvent.click(screen.getByRole('button',{name}))
it('keeps attribution open after collecting the three separate observations',()=>{
  const report=vi.fn()
  render(<IncidentTimeline report={report}/>)
  click('Pin this observation')
  click(/Credential field confirmed/)
  click('Pin this observation')
  expect(report).not.toHaveBeenCalledWith(true)
  click(/One protected read/)
  click('Pin this observation')
  expect(screen.getByRole('status')).toHaveTextContent('Exposure confirmed. Attribution remains open.')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('correlates safe public and private results and invalidates stale receipts',()=>{
  const config={uniformReply:true,secondFactor:true,cancelSession:true}
  expect(checkReopening('unknown',config).publicReply).toBe(checkReopening('rejected',config).publicReply)
  expect(checkReopening('unknown',config).audit).not.toBe(checkReopening('rejected',config).audit)
  expect(checkReopening('pending',config).publicReply).toContain('protected read blocked')
  expect(checkReopening('withdrawn',config).publicReply).toContain('old session refused')
  const report=vi.fn()
  render(<ReopeningReview report={report}/>)
  click(/^Required factor pending/)
  expect(screen.getByText('Protected read permitted before completion')).toBeVisible()
  for(const label of [/Use one public failure contract/,/Require the completed factor/,/Invalidate the exposed record/])click(label)
  expect(screen.queryByText('Protected read permitted before completion')).not.toBeInTheDocument()
  for(const label of [/^Unknown account/,/^Rejected primary evidence/,/^Required factor pending/,/^Old exposed session/,/^Fresh verified session/])click(label)
  expect(screen.getByRole('status')).toHaveTextContent('5 of 5 cases verified')
  expect(report).toHaveBeenLastCalledWith(true)
})
