import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { CorrelationDesk, IncidentRoutingDocket } from './IncidentDocket'

const click=(name:string|RegExp)=>fireEvent.click(screen.getByRole('button',{name}))

it('routes a filter failure outside MVC and distinguishes the verified denial',()=>{
  const report=vi.fn()
  render(<IncidentRoutingDocket report={report}/>)
  click('MVC advice')
  click('Internal enrollment conflict')
  click('MVC advice')
  click('Basic authentication refusal')
  click('MVC advice')
  expect(screen.getByRole('status')).toHaveTextContent('cannot handle')
  expect(screen.queryByText('HTTP 401')).toBeNull()
  click('AuthenticationEntryPoint')
  expect(screen.getByText(/WWW-Authenticate: Basic/)).toBeVisible()
  click('Verified caller denied')
  click('AccessDeniedHandler')
  expect(screen.getByText('HTTP 403')).toBeVisible()
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires an exact event join, redaction and a preserved challenge',()=>{
  const report=vi.fn()
  render(<CorrelationDesk report={report}/>)
  click('Attach event AC-053D')
  click('Resolve correlated case')
  expect(screen.getByRole('status')).toHaveTextContent('does not match')
  click('Attach event AC-048L')
  click('Resolve correlated case')
  expect(screen.getByLabelText('Public problem fields')).toHaveTextContent('fixture stack marker')
  click('Exclude internal details')
  click('Resolve correlated case')
  expect(screen.getByRole('status')).toHaveTextContent('lacks the Basic challenge')
  click('Preserve Basic challenge')
  click('Resolve correlated case')
  expect(screen.getByLabelText('Public problem fields')).not.toHaveTextContent('fixture stack marker')
  expect(screen.getByText('Credential policy · Account locked')).toBeVisible()
  click(/Ticket 2/);click('Attach event AC-053D');click('Resolve correlated case')
  click(/Ticket 3/);click('Attach event AC-066B');click('Resolve correlated case')
  expect(report).toHaveBeenLastCalledWith(true)
})
