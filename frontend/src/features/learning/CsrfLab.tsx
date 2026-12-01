import { useState } from 'react'
import { Database, Fingerprint, KeyRound, ShieldCheck, Workflow } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'

type Activity = { report: ReportActivity }
const routes = [
  { id: 'settings', label: 'Account settings', carrier: 'Session cookie', ambient: true },
  { id: 'renewal', label: 'Renewal endpoint', carrier: 'Refresh token in cookie', ambient: true },
  { id: 'service', label: 'Bearer-only API', carrier: 'Explicit Authorization header', ambient: false },
] as const

export function CsrfInventory({ report }: Activity) {
  const [checked, setChecked] = useState<string[]>([])
  const [attempt, setAttempt] = useState<{ id: string; correct: boolean }>()
  return <div className="mx-canvas browser-boundary-lab csrf-lab" data-work="csrf-inventory">
    <LabHeading label="Credential inventory" title="Which routes rely on credentials the browser attaches?">
      Classify how each fictional route authenticates. Assume cookies are eligible for the modeled requests and the bearer API accepts only an explicit header.
    </LabHeading>
    <ul className="boundary-ledger" aria-label="Request credential inventory">{routes.map(route => <li key={route.id}>
      <div><strong>{route.label}</strong><span>{route.carrier}</span></div>
      <div className="lifetime-actions" role="group" aria-label={route.label}>{[true, false].map(ambient => <button
        className="secondary-button" type="button" key={String(ambient)} onClick={() => {
          const correct = ambient === route.ambient
          const next = correct ? [...new Set([...checked, route.id])] : checked.filter(id => id !== route.id)
          setChecked(next); setAttempt({ id: route.id, correct }); report(next.length === routes.length)
        }}>{ambient ? 'Browser attaches' : 'Caller sets explicitly'}</button>)}</div>
      <span className="boundary-result">{checked.includes(route.id) ? 'Classification verified' : 'Awaiting correct classification'}</span>
    </li>)}</ul>
    {attempt && <Feedback title={attempt.correct ? 'Credential classified' : 'Recheck the credential carrier'} tone={attempt.correct ? 'trusted' : 'pending'}>
      {attempt.id === 'service' ? 'This route relies exclusively on the header set by its caller.' : 'The browser selects eligible cookies independently of application authentication logic.'}
    </Feedback>}
  </div>
}

const proofs = [{ id: 'valid', label: 'Matching proof' }, { id: 'missing', label: 'Missing proof' }, { id: 'mismatch', label: 'Mismatched proof' }] as const
export function CsrfTrace({ report }: Activity) {
  const [proof, setProof] = useState<(typeof proofs)[number]['id']>('missing')
  const [step, setStep] = useState(0)
  const [seen, setSeen] = useState<string[]>([])
  const valid = proof === 'valid'
  return <div className="mx-canvas browser-boundary-lab csrf-lab" data-work="csrf-trace">
    <LabHeading label="Validation trace" title="Follow a protected account update through the filter">
      Complete each trace. The account session is valid in all three fixtures. Compare the submitted proof to the value owned by that session.
    </LabHeading>
    <Switcher label="Submitted CSRF proof" options={proofs} value={proof} onChange={next => { setProof(next); setStep(0); report() }}/>
    <TechnicalPath label="Modeled synchronizer token check" nodes={[
      { id: 'call', label: 'Command', value: 'POST · authenticated fixture', icon: Workflow, tone: 'identity' },
      { id: 'store', label: 'Session repository', value: step >= 1 ? 'Expected proof loaded' : 'Pending', icon: Database, tone: step >= 1 ? 'trusted' : 'quiet', boundary: true },
      { id: 'compare', label: 'CSRF filter', value: step >= 2 ? valid ? 'Matches' : proof === 'missing' ? 'Proof absent' : 'Values differ' : 'Pending', icon: KeyRound, tone: step >= 2 ? valid ? 'trusted' : 'rejected' : 'quiet' },
      { id: 'handler', label: 'Controller', value: step === 3 ? valid ? 'Reached' : 'Skipped · 403' : 'Pending', icon: ShieldCheck, tone: step === 3 && valid ? 'trusted' : 'quiet' },
    ]}/>
    <button type="button" className="primary-button" disabled={step === 3} onClick={() => {
      const nextStep = step + 1
      const next = nextStep === 3 ? [...new Set([...seen, proof])] : seen
      setStep(nextStep); setSeen(next); report(next.length === proofs.length)
    }}>Advance validation</button>
    {step === 3 && <Feedback title={valid ? 'Protected command reached the handler' : 'Filter stopped the command'} tone={valid ? 'trusted' : 'rejected'}>
      The command still requires authentication and authorization. This trace models the CSRF check in isolation with the default denial status.
    </Feedback>}
  </div>
}

const sites = [{ id: 'same', label: 'Same site, different origin' }, { id: 'cross', label: 'Cross site' }] as const
const policies = [{ id: 'lax', label: 'Explicit Lax' }, { id: 'strict', label: 'Strict' }, { id: 'none', label: 'None + Secure' }] as const
export function CsrfCookiePolicy({ report }: Activity) {
  const [site, setSite] = useState<'same' | 'cross'>('same')
  const [policy, setPolicy] = useState<'lax' | 'strict' | 'none'>('lax')
  const [tested, setTested] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const eligible = site === 'same' || policy === 'none'
  function change() { setTested(false); report() }
  return <div className="mx-canvas browser-boundary-lab csrf-lab" data-work="csrf-site">
    <LabHeading label="Cookie eligibility" title="A different origin can still be same-site">
      Compare a same-site subdomain with a cross-site origin under Lax. Then test cross-site with Strict and None + Secure. All fixtures model HTTPS POSTs and assume other cookie eligibility rules permit transport.
    </LabHeading>
    <div className="boundary-address"><strong>{site === 'same' ? 'https://portal.example.test' : 'https://portal.other.test'}</strong><span aria-hidden="true">→</span><strong>https://api.example.test</strong></div>
    <Switcher label="Request site relationship" options={sites} value={site} onChange={next => { setSite(next); change() }}/>
    <Switcher label="SameSite policy" options={policies} value={policy} onChange={next => { setPolicy(next); change() }}/>
    <button className="primary-button" type="button" onClick={() => {
      const next = [...new Set([...seen, site + ':' + policy])]
      setSeen(next); setTested(true); report(['same:lax', 'cross:lax', 'cross:strict', 'cross:none'].every(item => next.includes(item)))
    }}>Evaluate cookie eligibility</button>
    {tested && <Feedback title={eligible ? 'Cookie eligible in this model' : 'Cookie withheld by SameSite'} tone={eligible ? 'pending' : 'trusted'}>
      {site === 'same' ? 'The HTTPS origins share a registrable domain. Origin-based and site-based checks answer different questions.' : policy === 'none'
        ? 'This setting permits cross-site eligibility. Browser privacy policy may still restrict the cookie.'
        : 'The modeled cross-site POST fails this SameSite check. Retain request-level protection for eligible cookie requests.'}
    </Feedback>}
  </div>
}

const repositories = [{ id: 'session', label: 'Server session' }, { id: 'cookie', label: 'Signed double-submit design' }] as const
const fields = [{ id: 'expected', label: 'Expected proof' }, { id: 'submitted', label: 'Submitted proof' }, { id: 'binding', label: 'Binding check' }] as const
export function CsrfRepositories({ report }: Activity) {
  const [kind, setKind] = useState<'session' | 'cookie'>('session')
  const [field, setField] = useState<(typeof fields)[number]['id']>()
  const [seen, setSeen] = useState<string[]>([])
  const explanation = {
    expected: kind === 'session' ? 'Read the proof from the server-owned session.' : 'Read the companion CSRF cookie and verify authenticity under the application’s policy.',
    submitted: 'Read the explicit request proof from the configured header or form field.',
    binding: kind === 'session' ? 'Compare against the proof stored for this session.' : 'Check the signed value is bound to this login session and agrees with the explicitly submitted proof.',
  }
  return <div className="mx-canvas browser-boundary-lab csrf-lab" data-work="csrf-repositories">
    <LabHeading label="Proof inspector" title="Find each value and the validation boundary">
      Inspect all three fields in both designs. Both require an explicit submission. Their source of trust differs.
    </LabHeading>
    <Switcher label="Proof design" options={repositories} value={kind} onChange={next => { setKind(next); setField(undefined); report() }}/>
    <TechnicalPath label="Expected proof, submitted proof and binding" selected={field} onSelect={id => {
      const next = fields.find(item => item.id === id)
      if (!next) return
      const inspected = [...new Set([...seen, kind + ':' + next.id])]
      setSeen(inspected); setField(next.id); report(inspected.length === fields.length * repositories.length)
    }} nodes={fields.map(({ id, label }, index) => ({
      id, label, value: seen.includes(kind + ':' + id) ? 'Inspected' : 'Inspect source',
      icon: [Database, Fingerprint, ShieldCheck][index], tone: field === id ? 'trusted' : 'identity',
    }))}/>
    {field && <Feedback title="Proof boundary inspected" tone="identity">{explanation[field]}</Feedback>}
  </div>
}

export function CsrfRelease({ report }: Activity) {
  const [settings, setSettings] = useState(false)
  const [renewal, setRenewal] = useState(false)
  const [exclusive, setExclusive] = useState(false)
  const [result, setResult] = useState(false)
  const passed = settings && renewal && exclusive
  const controls = [
    { label: 'Keep CSRF enabled for settings writes', check: settings, set: setSettings },
    { label: 'Keep CSRF enabled for cookie-backed renewal', check: renewal, set: setRenewal },
    { label: 'Verify the bearer API has no ambient fallback', check: exclusive, set: setExclusive },
  ]
  return <div className="mx-canvas browser-boundary-lab csrf-lab" data-work="csrf-final">
    <LabHeading label="Release review" title="Restore a missing proof without disabling the browser policy">
      Set separate rules for the settings form, renewal route and bearer API. Run the defensive fixtures and inspect which route still needs work.
    </LabHeading>
    <div className="boundary-controls">{controls.map(({ label, check, set }) => <label key={label}><input type="checkbox" checked={check} onChange={event => {
      set(event.target.checked); setResult(false); report()
    }}/>{label}</label>)}</div>
    <button type="button" className="primary-button" onClick={() => { setResult(true); report(passed) }}>Run route checks</button>
    {result && <Feedback title={passed ? 'Route policies verified' : 'Protection review failed'} tone={passed ? 'trusted' : 'rejected'}>
      {!settings ? 'The session-authenticated settings route still needs proof of intent.' : !renewal ? 'Renewal uses an ambient cookie even though its value is a token.'
        : !exclusive ? 'Verify that the bearer API cannot authenticate through a cookie or another ambient fallback.'
        : 'Both cookie routes reject missing proof and admit valid proof for further checks. The separate API still requires a valid explicit bearer token.'}
    </Feedback>}
  </div>
}
