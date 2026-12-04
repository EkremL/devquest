import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ClientPaths, Handoff, probe } from './OnboardingStudio'

const click = (name: string) => fireEvent.click(screen.getByRole('button',{name}))
const choose = (name:string, value:string) => fireEvent.change(screen.getByRole('combobox',{name}),{target:{value}})

describe('onboarding studio release 2', () => {
  it('stops at the earliest observed stage and permits a successful connection to the wrong catalog', () => {
    const target = { port:'55432', database:'ledger_stage', role:'ledger_app' }
    expect(probe(target).detail).toBe('ledger_stage / ledger_app')
    expect(probe({...target, database:'ledger_archive'}).result).toBe('Database unavailable')
    expect(probe({...target, role:'retired_app'}).result).toBe('Role rejected')
    expect(probe({...target, port:'5432',role:'retired_app'}).result).toBe('Connection refused')
  })
  it('requires an observed repair and a pinned comparison holding database and role constant', () => {
    const report=vi.fn()
    render(<ClientPaths report={report}/>)
    click('Pin Spring Boot observation')
    click('Inspect DataGrip');click('Pin DataGrip observation');click('Inspect Spring Boot')
    choose('Service port','55432');choose('Service database','ledger_stage');click('Probe service')
    expect(screen.getByRole('button',{name:'Retest the pinned service binding'})).toBeDisabled()
    choose('Service database','ledger')
    expect(screen.getByText('Awaiting probe')).toBeVisible()
    click('Probe service');click('Retest the pinned service binding')
    expect(report).toHaveBeenLastCalledWith(true)
  })
  it('rejects a green SQL receipt for staging and invalidates it when rebinding the service', () => {
    const report=vi.fn()
    render(<Handoff report={report}/>)
    click('Run clean package');click('Query as the service');click('Check container runtime')
    choose('Handoff recommendation','core');click('Cite containers receipt');click('File evidence-backed handoff')
    expect(screen.getByRole('status')).toHaveTextContent('SQL succeeded in staging')
    choose('Database binding','ledger');click('File evidence-backed handoff')
    expect(screen.getByRole('status')).toHaveTextContent('no current SQL receipt')
    click('Query as the service');click('Cite containers receipt');click('File evidence-backed handoff')
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
