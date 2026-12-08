import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ResponseCommitReview, WriterComparison } from './ResponseWriters'

const click = (name: string) => fireEvent.click(screen.getByRole('button',{name}))

describe('response writers', () => {
  it('reports distinct writer paths for the same public status', () => {
    const report = vi.fn()
    render(<WriterComparison report={report}/>)
    click('Inspect no basic header writer')
    click('Inspect rejected basic proof writer')
    expect(screen.getByText('Invoked by ExceptionTranslationFilter')).toBeVisible()
    expect(screen.getByText('Invoked by BasicAuthenticationFilter')).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent('2 of 4')
    click('Compare verified callers')
    click('Inspect verified creator writer')
    click('Inspect verified reader writer')
    expect(screen.getByText('AccessDeniedHandler')).toBeVisible()
    expect(report).toHaveBeenLastCalledWith(true)
  })

  it('rechecks independent writer paths without adding a challenge to a denial', () => {
    const report = vi.fn()
    render(<ResponseCommitReview report={report}/>)
    click('No Basic header')
    expect(screen.getByText('WWW-Authenticate absent')).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent('late header is absent')
    click('Rejected Basic proof')
    expect(screen.getByText(/WWW-Authenticate: Basic/)).toBeVisible()
    click('Set anonymous challenge before flush')
    expect(screen.queryByLabelText('Public JSON response')).toBeNull()
    click('No Basic header')
    expect(screen.getByText(/WWW-Authenticate: Basic/)).toBeVisible()
    click('Rejected Basic proof')
    click('Verified creator')
    expect(screen.getByText('HTTP 403')).toBeVisible()
    expect(screen.getByText('WWW-Authenticate absent')).toBeVisible()
    click('Verified reader')
    expect(report).toHaveBeenLastCalledWith(true)
  })
})
