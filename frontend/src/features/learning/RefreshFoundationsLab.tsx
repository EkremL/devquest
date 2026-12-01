import { useState } from 'react'
import { Fingerprint, KeyRound, Server } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './authorization-lab.css'
import './architecture-lifecycle-lab.css'

type Activity = { report: ReportActivity }
const durations = [{ id: '5', label: '5-minute access' }, { id: '30', label: '30-minute access' }] as const
const renewalCutoff = 30
const validAt = (time: number, expiry: number) => time < expiry

function AccessRail({ minute, expiry, issuedAt = 0 }: { minute: number; expiry: number; issuedAt?: number }) {
  return <div className="lifetime-rail" aria-label={'Minute ' + minute + ', expiry minute ' + expiry}>
    <div className="lifetime-track" aria-hidden="true">
      <span className="lifetime-valid" style={{ left: issuedAt / 30 * 100 + '%', width: (expiry - issuedAt) / 30 * 100 + '%' }}/>
      <span className="lifetime-marker" style={{ left: minute / 30 * 100 + '%' }}/>
    </div>
    <div className="lifetime-labels"><span>Issued · {issuedAt} min</span><span>Expiry · {expiry} min</span><span>Clock · {minute} min</span></div>
  </div>
}

export function AccessWindow({ report }: Activity) {
  const [lifetime, setLifetime] = useState<'5' | '30'>('5')
  const [minute, setMinute] = useState(4)
  const [result, setResult] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const expiry = Number(lifetime)
  const accepted = validAt(minute, expiry)
  function changed() { setResult(false); report() }
  return <div className="mx-canvas auth-workbench refresh-workbench" data-work="refresh-window">
    <LabHeading label="Lifetime laboratory" title="What changes at the exact instant access expires?">
      Compare minute 4 with minute 5 for the short credential. Then compare the longer credential at minute 5. Assume verified claims and an exact clock without tolerance.
    </LabHeading>
    <Switcher label="Access token lifetime" options={durations} value={lifetime} onChange={(next) => { setLifetime(next); changed() }}/>
    <AccessRail minute={minute} expiry={expiry}/>
    <label className="lifetime-clock">Elapsed time · {minute} min
      <input type="range" min="0" max="30" value={minute} aria-label="Elapsed minutes" onChange={(event) => { setMinute(Number(event.target.value)); changed() }}/>
    </label>
    <div className="lifetime-actions">
      <button className="secondary-button" type="button" disabled={minute === 30} onClick={() => { setMinute(minute + 1); changed() }}>Advance one minute</button>
      <button className="primary-button" type="button" onClick={() => {
        const next = [...new Set([...seen, lifetime + ':' + minute])]
        setSeen(next); setResult(true)
        report(['5:4', '5:5', '30:5'].every((key) => next.includes(key)))
      }}>Check access at this time</button>
    </div>
    {result && <Feedback title={accepted ? 'Access accepted before expiry' : 'Access rejected at or after expiry'} tone={accepted ? 'trusted' : 'rejected'}>
      {accepted ? 'If disclosed now, this illustrative access token has at most ' + (expiry - minute) + ' minutes remaining under the stated assumptions.'
        : 'At the expiry boundary the verifier no longer accepts this access credential.'}
    </Feedback>}
  </div>
}

const strategies = [
  { id: 'direct', label: 'Short access · sign in again' },
  { id: 'long', label: 'Long access · no renewal' },
  { id: 'refresh', label: 'Short access · renewable session' },
] as const
type Strategy = (typeof strategies)[number]['id']

export function ContinuityCompare({ report }: Activity) {
  const [strategy, setStrategy] = useState<Strategy>('direct')
  const [minute, setMinute] = useState(0)
  const [expiry, setExpiry] = useState(5)
  const [result, setResult] = useState<'accepted' | 'renew' | 'signin' | 'renewed' | null>(null)
  const [seen, setSeen] = useState<string[]>([])
  const cutOff = !validAt(minute, renewalCutoff)
  function remember(key: string) {
    const next = [...new Set([...seen, key])]
    setSeen(next)
    report(['direct:signin', 'long:accepted', 'refresh:accepted'].every((item) => next.includes(item)))
  }
  return <div className="mx-canvas auth-workbench refresh-workbench" data-work="refresh-continuity">
    <LabHeading label="Login continuity" title="Compare three paths at the same six-minute checkpoint">
      Move to minute 6 under each strategy. Inspect the API outcome and finish the successful renewal path using the issuer.
    </LabHeading>
    <Switcher label="Continuity policy" options={strategies} value={strategy} onChange={(next) => {
      setStrategy(next); setMinute(0); setExpiry(next === 'long' ? 30 : 5); setResult(null); report()
    }}/>
    <AccessRail minute={minute} expiry={expiry} issuedAt={strategy === 'refresh' ? expiry - 5 : 0}/>
    <div className="lifetime-actions">
      <button className="secondary-button" type="button" disabled={minute >= 6} onClick={() => { setMinute(6); setResult(null); report() }}>Jump to minute 6</button>
      <button className="primary-button" type="button" onClick={() => {
        const next = validAt(minute, expiry) ? 'accepted' : strategy === 'refresh' && !cutOff ? 'renew' : 'signin'
        setResult(next)
        if (minute === 6) remember(strategy + ':' + next)
        else report()
      }}>Make protected call</button>
      {result === 'renew' && <button className="secondary-button" type="button" onClick={() => {
        setExpiry(minute + 5); setResult('renewed'); report()
      }}>Request renewal at issuer</button>}
    </div>
    {result && <Feedback title={{
      accepted: 'Current access accepted', renew: 'Access expired · renewal available', signin: 'Interactive sign-in required', renewed: 'Replacement access issued',
    }[result]} tone={result === 'accepted' || result === 'renewed' ? 'trusted' : 'pending'}>
      {{
        accepted: strategy === 'long' ? 'The long access credential was still accepted. Its remaining acceptance window is longer.'
          : 'The resource server accepted the current access credential within its short window.',
        renew: 'The API cannot renew this access. The client may ask the issuer because its independent renewal grant is still active.',
        signin: 'This client has no eligible renewal option.',
        renewed: 'Issuer renewal created a fresh five-minute access window without an interactive sign-in. Call the API again to use it.',
      }[result]}
    </Feedback>}
  </div>
}

const credentials = [{ id: 'access', label: 'Access token purpose' }, { id: 'refresh', label: 'Refresh token purpose' }] as const
const destination = [{ id: 'resource', label: 'Protected API' }, { id: 'issuer', label: 'Issuer token endpoint' }] as const
export function CredentialDestination({ report }: Activity) {
  const [credential, setCredential] = useState<'access' | 'refresh'>('access')
  const [target, setTarget] = useState<'resource' | 'issuer'>('resource')
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const correct = credential === 'access' ? target === 'resource' : target === 'issuer'
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench refresh-workbench" data-work="refresh-destination">
    <LabHeading label="Trust boundary inspector" title="Which system should see each credential type?">
      Inspect both intended destinations and the refresh-to-API mismatch. The inspector evaluates purpose labels and sends no requests.
    </LabHeading>
    <Switcher label="Credential purpose" options={credentials} value={credential} onChange={(next) => { setCredential(next); changed() }}/>
    <Switcher label="Selected destination" options={destination} value={target} onChange={(next) => { setTarget(next); changed() }}/>
    <TechnicalPath label="Credential purpose and receiver" nodes={[
      { id: 'client', label: 'Authorized client', value: credential === 'access' ? 'Present access evidence' : 'Request new access', icon: Fingerprint, tone: 'identity' },
      { id: 'boundary', label: 'Recipient', value: target === 'resource' ? 'Resource server' : 'Authorization server', icon: Server, boundary: true, tone: 'pending' },
      { id: 'check', label: 'Purpose check', value: checked ? (correct ? 'Expected credential type' : 'Wrong destination · stop') : 'Awaiting inspection', icon: KeyRound, tone: checked ? (correct ? 'trusted' : 'rejected') : 'quiet' },
    ]}/>
    <button type="button" className="primary-button" onClick={() => {
      setChecked(true)
      const next = [...new Set([...seen, credential + ':' + target])]
      setSeen(next)
      report(['access:resource', 'refresh:issuer', 'refresh:resource'].every((key) => next.includes(key)))
    }}>Inspect destination</button>
    {checked && <Feedback title={correct ? 'Credential purpose matches' : 'Credential purpose mismatch'} tone={correct ? 'trusted' : 'rejected'}>
      {correct ? (target === 'issuer' ? 'Only the issuer may use an eligible refresh grant to issue new access.' : 'The protected API verifies the access credential for its own audience and policy.')
        : 'The selected destination does not accept this credential for the operation under review.'}
    </Feedback>}
  </div>
}

const clients = [
  { id: 'browser', label: 'Browser with trusted backend', evidence: 'The browser uses a separate session. The confidential client lives on the server.', expected: 'server' },
  { id: 'native', label: 'Installed native app', evidence: 'A distributed app cannot keep a shared embedded secret confidential.', expected: 'public' },
  { id: 'job', label: 'One-shot confidential job', evidence: 'The job acts as its own workload identity and obtains short-lived access when it runs.', expected: 'direct' },
] as const
const clientPlans = [
  { id: 'server', label: 'Server-side issuer credentials' },
  { id: 'public', label: 'Public-client renewal safeguards' },
  { id: 'direct', label: 'Fresh client-credentials access' },
] as const
export function ClientRenewalReview({ report }: Activity) {
  const [client, setClient] = useState<(typeof clients)[number]>(clients[0])
  const [plan, setPlan] = useState<(typeof clientPlans)[number]['id']>('direct')
  const [checked, setChecked] = useState(false)
  const [verified, setVerified] = useState<string[]>([])
  const correct = client.expected === plan
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench refresh-workbench" data-work="refresh-clients">
    <LabHeading label="Client architecture review" title="Match renewal responsibilities to each client boundary">
      Inspect each trust boundary and choose a suitable plan for the given workload. The browser case assumes a trusted server already exists.
    </LabHeading>
    <Switcher label="Client type" options={clients} value={client.id} onChange={(next) => {
      setClient(clients.find(({ id }) => id === next) ?? clients[0]); changed()
    }}/>
    <div className="lab-inspect"><strong>Deployment evidence</strong><span>{client.evidence}</span></div>
    <Switcher label="Proposed credential plan" options={clientPlans} value={plan} onChange={(next) => { setPlan(next); changed() }}/>
    <button className="primary-button" type="button" onClick={() => {
      const next = correct ? [...new Set([...verified, client.id])] : verified
      setVerified(next); setChecked(true)
      report(next.length === clients.length)
    }}>Verify client plan</button>
    {checked && <Feedback title={correct ? 'Plan fits the client boundary' : 'Plan does not fit the workload'} tone={correct ? 'trusted' : 'rejected'}>
      {correct ? (client.id === 'native' ? 'If the issuer grants refresh, apply public-client replay protections.' : client.id === 'job' ? 'This job can obtain access with authorized client credentials and ordinarily needs no refresh token.' : 'The backend holds issuer credentials and the browser operates within its separate application session.')
        : client.evidence}
    </Feedback>}
  </div>
}

export function RenewalRelease({ report }: Activity) {
  const [lifetime, setLifetime] = useState<'5' | '30'>('30')
  const [renewal, setRenewal] = useState(false)
  const [cutoff, setCutoff] = useState(false)
  const [checked, setChecked] = useState(false)
  const [sawGap, setSawGap] = useState(false)
  const expiry = Number(lifetime)
  const atSix = !validAt(6, expiry) && renewal
  const atThirty = !renewal || cutoff
  const ready = expiry === 5 && atSix && atThirty
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench refresh-workbench" data-work="refresh-release">
    <LabHeading label="Continuity release review" title="Keep a dashboard signed in without leaving access or renewal open-ended">
      Test the baseline. The dashboard requires a five-minute access window, a renewal at minute 6 without interactive sign-in, and denial of renewal at the separate cutoff.
    </LabHeading>
    <Switcher label="Release access lifetime" options={durations} value={lifetime} onChange={(next) => { setLifetime(next); changed() }}/>
    <div className="auth-controls">
      <label><input type="checkbox" checked={renewal} onChange={(event) => { setRenewal(event.target.checked); changed() }}/> Allow issuer-only renewal for this dashboard</label>
      <label><input type="checkbox" checked={cutoff} onChange={(event) => { setCutoff(event.target.checked); changed() }}/> Stop renewal at minute 30</label>
    </div>
    {checked && <ul className="auth-tests" aria-label="Lifecycle release evidence">
      <li><span>Initial access at minute 5</span><span>Expected expired</span><strong data-allowed={expiry === 5}>{validAt(5, expiry) ? 'Still active' : 'Expired'}</strong></li>
      <li><span>Renewal at minute 6</span><span>Expected replacement</span><strong data-allowed={atSix}>{atSix ? 'Replacement available' : renewal ? 'Long access still active' : 'Renewal unavailable'}</strong></li>
      <li><span>Renewal at minute 30</span><span>Expected denied</span><strong data-allowed={atThirty}>{atThirty ? 'Renewal denied' : 'Renewal still allowed'}</strong></li>
    </ul>}
    <button className="primary-button" type="button" onClick={() => {
      if (!ready) setSawGap(true)
      setChecked(true)
      report(sawGap && ready)
    }}>Run lifecycle contract</button>
    {checked && <Feedback title={ready ? 'Credential lifecycle contract verified' : 'Credential lifecycle contract incomplete'} tone={ready ? 'trusted' : 'rejected'}>
      {ready ? 'The checks show limited access exposure and a separate renewal cutoff. An unsuccessful renewal can require sign-in.'
        : 'Review the access expiry, client continuity and issuer cutoff as separate guarantees.'}
    </Feedback>}
  </div>
}
