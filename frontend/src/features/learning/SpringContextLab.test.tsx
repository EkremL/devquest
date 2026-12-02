import { fireEvent, render, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { TestAuthorityBench, TestPrincipalCompatibility, TestRequestTrace } from './SpringContextLab'

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
const result = () => screen.getByRole('status')

it('compares prefixed role and literal authorities', () => {
  const report = vi.fn()
  render(<TestAuthorityBench report={report}/>)
  click('Evaluate authority rule')
  expect(result()).toHaveTextContent('Authority matches')
  click('authorities = EDITOR')
  expect(screen.queryByRole('status')).toBeNull()
  click('Evaluate authority rule')
  expect(result()).toHaveTextContent('Authority differs')
  click('authorities = report:write')
  click('hasAuthority report:write')
  click('Evaluate authority rule')
  expect(report).toHaveBeenLastCalledWith(true)
})

it('distinguishes missing CSRF, anonymous, wrong authority and allowed writes', () => {
  const report=vi.fn()
  render(<TestRequestTrace report={report}/>)
  click('Signed-in writer')
  click('Run protected request fixture')
  expect(result()).toHaveTextContent('CSRF rejects')
  fireEvent.click(screen.getByRole('checkbox',{name:'Provide valid CSRF fixture'}))
  for (const [caller,status] of [['Anonymous request','401'],['Signed-in reader','403'],['Signed-in writer','204']]) {
    click(caller)
    expect(screen.queryByRole('status')).toBeNull()
    click('Run protected request fixture')
    expect(screen.getByText('HTTP '+status)).toBeVisible()
  }
  expect(report).toHaveBeenLastCalledWith(true)
})

it('requires a compatible domain principal independently of authority', () => {
  const report=vi.fn()
  render(<TestPrincipalCompatibility report={report}/>)
  click('Inspect principal compatibility')
  expect(result()).toHaveTextContent('Domain principal is missing')
  click('Workspace-aware principal')
  click('Inspect principal compatibility')
  expect(result()).toHaveTextContent('Domain principal is compatible')
  expect(report).toHaveBeenLastCalledWith(true)
})
