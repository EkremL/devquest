import { describe, expect, it } from 'vitest'
import { compareOrigin, corsExchange } from './CorsBoundaryInstrument'

describe('CORS teaching fixture', () => {
  it('treats the explicit default port and path as the same origin', () => {
    const fields = compareOrigin('https://desk.example.test', 'https://desk.example.test:443/reports')
    expect(fields.every(field => field.a === field.b)).toBe(true)
  })

  it('identifies a changed scheme, host and non-default port', () => {
    const fields = compareOrigin('https://desk.example.test', 'http://api.example.test:8080/reports')
    expect(fields.filter(field => field.a !== field.b).map(field => field.kind)).toEqual(['Scheme', 'Host', 'Effective port'])
  })

  it('separates direct transmission, a refused preflight and browser exposure', () => {
    expect(corsExchange({ preflight: false, permission: false, shared: false })).toEqual({ sent: true, exposed: false })
    expect(corsExchange({ preflight: true, permission: false, shared: true })).toEqual({ sent: false, exposed: false })
    expect(corsExchange({ preflight: true, permission: true, shared: false })).toEqual({ sent: true, exposed: false })
    expect(corsExchange({ preflight: true, permission: true, shared: true })).toEqual({ sent: true, exposed: true })
  })
})
