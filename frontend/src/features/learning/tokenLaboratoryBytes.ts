const encoder = new TextEncoder()

export function encodeTokenPart(text: string) {
  const bytes = encoder.encode(text)
  return btoa(Array.from(bytes, value => String.fromCharCode(value)).join(''))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodeTokenPart(part: string) {
  return Uint8Array.from(atob(part.replace(/-/g, '+').replace(/_/g, '/')), value => value.charCodeAt(0))
}

const support = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJodHRwczovL2lzc3Vlci5leGFtcGxlLnRlc3QiLCJzdWIiOiJhY2N0LTQyIiwiYXVkIjoic3VwcG9ydC1hcGkiLCJpYXQiOjkwLCJuYmYiOjEwMCwiZXhwIjoxNjB9.DhiYdN6OLn7T1o-lr-jQ4tLY6G85P5HsPi1_z4-yTpU'
const billing = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJodHRwczovL2lzc3Vlci5leGFtcGxlLnRlc3QiLCJzdWIiOiJhY2N0LTQyIiwiYXVkIjoiYmlsbGluZy1hcGkiLCJpYXQiOjkwLCJuYmYiOjEwMCwiZXhwIjoxNjB9.r1rh6lhoeqQSfMh-ZcmUjIFZh6U0_7lF3PFrJGT76e4'
const [header, body, tag] = support.split('.')
const changed = [header, encodeTokenPart(new TextDecoder().decode(decodeTokenPart(body)).replace('acct-42', 'acct-43')), tag].join('.')
export const validationSpecimens = [
  { label: 'Support specimen', compact: support },
  { label: 'Billing specimen', compact: billing },
  { label: 'Damaged specimen', compact: changed },
  { label: 'Missing segment', compact: [header, body].join('.') },
] as const
const fixtureMaterial = 'I9lxqjNO1PaHjrz1EfZYPaAF3ClU8qpGhOyF9RwlC78'
export const specimenIssuer = 'https://issuer.example.test'

export async function inspectValidationSpecimen(index: number) {
  const specimen = validationSpecimens[index]
  const parts = specimen.compact.split('.')
  if (parts.length !== 3) return { phase:'shape', claims:undefined } as const
  const claims = JSON.parse(new TextDecoder().decode(decodeTokenPart(parts[1]))) as {
    iss:string; sub:string; aud:string; iat:number; nbf:number; exp:number
  }
  // Fixed synthetic inputs and key. A verifier's local policy selects the algorithm.
  const verifier = await crypto.subtle.importKey('raw', decodeTokenPart(fixtureMaterial), {name:'HMAC',hash:'SHA-256'}, false, ['verify'])
  const verified = await crypto.subtle.verify('HMAC', verifier, decodeTokenPart(parts[2]), encoder.encode(parts[0]+'.'+parts[1]))
  return {
    phase: !verified ? 'integrity' : claims.aud !== 'support-api' ? 'audience' : 'accepted',
    claims,
  } as const
}

export function strictTokenWindow(now: number, skew: number, notBefore: boolean) {
  if (notBefore && now < 100 - skew) return 'early'
  return now >= 160 + skew ? 'expired' : 'inside'
}

export function tokenBytes(text: string) {
  return Array.from(encoder.encode(text), byte => byte.toString(16).padStart(2, '0'))
}
