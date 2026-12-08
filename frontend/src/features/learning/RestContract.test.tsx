import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ProjectionReview, RouteExposureWorkbench } from './RestContract'

const click = (name: string) => fireEvent.click(screen.getByRole('button',{name}))

describe('REST release evidence', () => {
  it('compares the exposed profile with the repaired route and exact allowlist', () => {
    const report = vi.fn()
    render(<RouteExposureWorkbench report={report}/>)
    click('Profile · anonymous')
    expect(screen.getByRole('status')).toHaveTextContent('200 · Controller reached')
    click('Require profile identity')
    click('Profile · anonymous')
    expect(screen.getByRole('status')).toHaveTextContent('401 · Controller skipped')
    click('Profile · verified caller')
    click('Public status · anonymous')
    click('Unlisted route · verified caller')
    expect(screen.getByRole('status')).toHaveTextContent('403 · Controller skipped')
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('keeps 200 after removing the internal field', () => {
    const report = vi.fn()
    render(<ProjectionReview report={report}/>)
    click('Profile · verified caller')
    expect(screen.getByLabelText('Response body')).toHaveTextContent('internalAccountRef')
    click('Return only displayName')
    expect(screen.queryByLabelText('Response body')).toBeNull()
    click('Profile · verified caller')
    expect(screen.getByLabelText('Response body')).not.toHaveTextContent('internalAccountRef')
    expect(screen.getByRole('status')).toHaveTextContent('profile still returns 200')
    click('Profile · anonymous')
    click('Public status · anonymous')
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
