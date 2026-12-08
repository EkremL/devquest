import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConfigRuleDiff, ContextPolicyReview } from './ConfigReview'

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', {name}))

describe('configuration review', () => {
  it('exposes the shadowed rule and checks neighbors after reordering', () => {
    const report = vi.fn()
    render(<ConfigRuleDiff report={report}/>)
    click(/GET \/api\/status/)
    const row = screen.getByRole('row',{name:/GET \/api\/status/})
    expect(within(row).getByText('Broad fallback within /api')).toBeVisible()
    click('Move exact rules above broad deny')
    expect(within(row).getByText('Pending')).toBeVisible()
    for(const route of [/GET \/api\/status/, /GET \/api\/profile.*Verified/, /GET \/api\/profile.*Anonymous/, /POST \/api\/status/, /GET \/health-details/]) click(route)
    expect(within(row).getByText('Public rule permits')).toBeVisible()
    expect(screen.getByText('Verified caller required')).toBeVisible()
    expect(screen.getByText('Catch-all chain guard',{selector:'td'})).toBeVisible()
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('checks whether the same session ID yields identity on a second request', () => {
    const report = vi.fn()
    render(<ContextPolicyReview report={report}/>)
    click('Run first GET')
    click('Run second GET')
    expect(screen.getByText('Repository restored context')).toBeVisible()
    click('STATELESS policy')
    click('Run first GET')
    click('Run second GET')
    expect(screen.getByText('200 · fixture-reviewer')).toBeVisible()
    expect(screen.getByText('401 · identity required')).toBeVisible()
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
