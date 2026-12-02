import { useState } from 'react'
import { Clock3, Database, KeyRound, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './security-test-strategy-lab.css'

type Activity = { report: ReportActivity }

const registration = [
  { id: 'new', label: 'Available name', encode: 'Encoder called', write: 'One encoded account saved', result: 'Registration accepted' },
  { id: 'taken', label: 'Existing name', encode: 'Encoder skipped', write: 'No write', result: 'Registration rejected' },
  { id: 'failure', label: 'Encoder unavailable', encode: 'Encoder failed', write: 'No write', result: 'Registration stopped' },
] as const

export function RegistrationUnitTrace({ report }: Activity) {
  const [caseId, setCaseId] = useState<(typeof registration)[number]['id']>('new')
  const [step, setStep] = useState(0)
  const [seen, setSeen] = useState<string[]>([])
  const fixture = registration.find(item => item.id === caseId)!
  return <div className="mx-canvas browser-boundary-lab test-strategy-lab" data-work="unit-registration">
    <LabHeading label="Registration trace" title="Which collaborator must stay untouched?">
      Trace all three cases. The lookup and encoder responses are controlled fixtures. Watch the save boundary.
    </LabHeading>
    <Switcher label="Registration fixture" options={registration} value={caseId} onChange={next => {
      setCaseId(next); setStep(0); report()
    }}/>
    <TechnicalPath label="Call and side-effect trace" nodes={[
      { id: 'lookup', label: 'Account lookup', value: step ? (caseId === 'taken' ? 'Duplicate found' : 'Name available') : 'Awaiting call', icon: Database, tone: step ? 'identity' : 'quiet' },
      { id: 'encode', label: 'Encoder', value: step >= 2 ? fixture.encode : 'Awaiting decision', icon: KeyRound, tone: step >= 2 ? 'identity' : 'quiet', boundary: true },
      { id: 'save', label: 'Persistence port', value: step === 3 ? fixture.write : 'Awaiting result', icon: ShieldCheck, tone: step === 3 && caseId === 'new' ? 'trusted' : 'quiet' },
    ]}/>
    <button type="button" className="primary-button" disabled={step === 3} onClick={() => {
      const nextStep = step + 1
      const next = nextStep === 3 ? [...new Set([...seen, caseId])] : seen
      setStep(nextStep); setSeen(next); report(next.length === registration.length)
    }}>Advance registration trace</button>
    {step === 3 && <Feedback title={fixture.result} tone={caseId === 'new' ? 'trusted' : 'pending'}>
      Assert the exact save interaction for success and its absence for both failures.
    </Feedback>}
  </div>
}

const states = [
  { id: 'active', label: 'Active, matching proof', expected: 'Session issued', callback: 'Issuer called once' },
  { id: 'incorrect', label: 'Active, incorrect proof', expected: 'Rejected', callback: 'Issuer untouched' },
  { id: 'locked', label: 'Locked, matching proof', expected: 'Rejected', callback: 'Issuer untouched' },
  { id: 'disabled', label: 'Disabled, matching proof', expected: 'Rejected', callback: 'Issuer untouched' },
] as const

export function AccountUnitMatrix({ report }: Activity) {
  const [included, setIncluded] = useState<string[]>([])
  const [verifyIssuer, setVerifyIssuer] = useState(false)
  const [checked, setChecked] = useState(false)
  const complete = included.length === states.length && verifyIssuer
  return <div className="mx-canvas browser-boundary-lab test-strategy-lab" data-work="unit-matrix">
    <LabHeading label="Account matrix" title="A valid proof can still belong to a blocked account">
      Select the four cases and add an issuer assertion. The model applies account policy separately from proof matching.
    </LabHeading>
    <ul className="strategy-matrix" aria-label="Authentication branch assertions">{states.map(row => <li key={row.id}>
      <label><input type="checkbox" checked={included.includes(row.id)} onChange={event => {
        setIncluded(event.target.checked ? [...included, row.id] : included.filter(id => id !== row.id)); setChecked(false); report()
      }}/>{row.label}</label>
      <span>{included.includes(row.id) ? row.expected : 'Case missing'}</span>
      <strong>{included.includes(row.id) && verifyIssuer ? row.callback : 'Side effect unverified'}</strong>
    </li>)}</ul>
    <div className="boundary-controls"><label><input type="checkbox" checked={verifyIssuer} onChange={event => {
      setVerifyIssuer(event.target.checked); setChecked(false); report()
    }}/>Verify issuer interactions</label></div>
    <button type="button" className="primary-button" onClick={() => { setChecked(true); report(complete) }}>Check account coverage</button>
    {checked && <Feedback title={complete ? 'Account coverage verified' : 'Account evidence incomplete'} tone={complete ? 'trusted' : 'pending'}>
      Check both the returned result and whether a credential was issued. A rejection alone does not establish that issuance was prevented.
    </Feedback>}
  </div>
}

const probes = [
  { id: 'hash', label: 'Password matching', weak: 'Compare two encoded strings', strong: 'Match the raw fixture and reject a different one', expected: 'A matching fixture passes and a different fixture fails.' },
  { id: 'claims', label: 'Token generation', weak: 'Assert a nonempty result', strong: 'Independently verify signature and expected claims', expected: 'The verifier confirms the signature and the expected issuer, audience and subject.' },
  { id: 'clock', label: 'Token validation', weak: 'Assert one valid instant', strong: 'Test immediately before and exactly at expiry', expected: 'With zero tolerance, a valid token is accepted before expiry and rejected at expiry.' },
] as const
export function UnitAssertionBench({ report }: Activity) {
  const [active, setActive] = useState<(typeof probes)[number]['id']>('hash')
  const [choice, setChoice] = useState<boolean>()
  const [seen, setSeen] = useState<string[]>([])
  const probe = probes.find(item => item.id === active)!
  return <div className="mx-canvas browser-boundary-lab test-strategy-lab" data-work="unit-assertions">
    <LabHeading label="Assertion inspector" title="What would the test actually prove?">
      Compare assertion designs for hashing, token generation and expiry. Run a meaningful assertion for each.
    </LabHeading>
    <Switcher label="Assertion target" options={probes} value={active} onChange={next => { setActive(next); setChoice(undefined); report() }}/>
    <div className="lifetime-actions">{[false, true].map(strong => <button type="button" className="secondary-button" key={String(strong)} onClick={() => {
      const next = strong ? [...new Set([...seen, active])] : seen
      setChoice(strong); setSeen(next); report(strong && next.length === probes.length)
    }}>{strong ? probe.strong : probe.weak}</button>)}</div>
    {choice !== undefined && <Feedback title={choice ? 'Assertion measures the requirement' : 'Assertion leaves an evidence gap'} tone={choice ? 'trusted' : 'pending'}>
      {choice ? probe.expected : 'The selected assertion can fail for irrelevant reasons or pass while leaving the main guarantee untested.'}
    </Feedback>}
  </div>
}

const renewals = [
  { id:'eligible', label:'Current, valid grant', result:'Replace once', calls:'Stage one rotation', detail:'Verify the expected replacement and lineage references.' },
  { id:'expired', label:'Expired at the cutoff', result:'Deny renewal', calls:'No rotation', detail:'The fixed clock is exactly at expiry.' },
  { id:'invalid', label:'Unverified proof', result:'Deny renewal', calls:'No rotation or containment', detail:'An invalid proof does not justify a grant-family mutation.' },
  { id:'reuse', label:'Verified retired proof', result:'Deny and invoke containment', calls:'Contain this family', detail:'The fixture adopts the strict issuer policy from Module 6.' },
] as const
export function RefreshUnitTrace({ report }: Activity) {
  const [active, setActive] = useState<(typeof renewals)[number]['id']>('eligible')
  const [verified, setVerified] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const fixture = renewals.find(item => item.id === active)!
  return <div className="mx-canvas browser-boundary-lab test-strategy-lab" data-work="unit-refresh">
    <LabHeading label="Refresh observation" title="Verify which transition the service requests">
      Run all four fixtures and inspect the expected interaction. No database or authentication traffic is involved.
    </LabHeading>
    <Switcher label="Grant fixture" options={renewals} value={active} onChange={next => { setActive(next); setVerified(false); report() }}/>
    <TechnicalPath label="Refresh fixture and observed transition" nodes={[
      { id:'grant', label:'Issuer state', value:fixture.label, icon:Clock3, tone:'identity' },
      { id:'policy', label:'Service decision', value:verified?fixture.result:'Awaiting run', icon:ShieldCheck, tone:verified?'identity':'quiet', boundary:true },
      { id:'repo', label:'Expected repository call', value:verified?fixture.calls:'Awaiting run', icon:Database, tone:verified?'trusted':'quiet' },
    ]}/>
    <button type="button" className="primary-button" onClick={() => {
      const next = [...new Set([...seen, active])]
      setSeen(next); setVerified(true); report(next.length === renewals.length)
    }}>Run refresh case</button>
    {verified && <Feedback title="Refresh interaction inspected" tone="trusted">{fixture.detail} A mock does not establish commit or locking behavior.</Feedback>}
  </div>
}

const regressions = [
  { id:'state', label:'Assert no issuance for a disabled account', actual:'Disabled account reached the issuer' },
  { id:'expiry', label:'Assert rejection at expiry with a fixed clock', actual:'An expired token remained valid at equality' },
  { id:'rollback', label:'Reserve rotation rollback for PostgreSQL integration', actual:'Repository mock cannot prove rollback' },
] as const
export function AuthUnitRegression({ report }: Activity) {
  const [enabled, setEnabled] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const complete = enabled.length === regressions.length
  return <div className="mx-canvas browser-boundary-lab test-strategy-lab" data-work="unit-final">
    <LabHeading label="Regression bench" title="Make the incomplete suite detect two regressions">
      The existing happy path is green. Add the missing probes and separate the storage guarantee into its own suite.
    </LabHeading>
    <ul className="strategy-matrix" aria-label="Regression results">{regressions.map(item => <li key={item.id}>
      <label><input type="checkbox" checked={enabled.includes(item.id)} onChange={event => {
        setEnabled(event.target.checked ? [...enabled, item.id] : enabled.filter(id => id !== item.id)); setChecked(false); report()
      }}/>{item.label}</label>
      <span>{checked && enabled.includes(item.id) ? item.actual : 'Evidence pending'}</span>
    </li>)}</ul>
    <button type="button" className="primary-button" onClick={() => { setChecked(true); report(complete) }}>Run regression review</button>
    {checked && <Feedback title={complete ? 'Regressions detected and storage gap recorded' : 'Regression review incomplete'} tone={complete ? 'trusted' : 'pending'}>
      A failing assertion is useful when it identifies the defect. Keep the persistence claim separate from the unit-test result.
    </Feedback>}
  </div>
}
