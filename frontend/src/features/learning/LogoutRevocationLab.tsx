import { useState } from 'react'
import { Clock3, Database, Fingerprint, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './authorization-lab.css'
import './architecture-lifecycle-lab.css'
import './refresh-issuer-lab.css'
import './session-revocation-lab.css'

type Activity = { report: ReportActivity }
const architectures = [{ id: 'session', label: 'HTTP session' }, { id: 'token', label: 'Stateless access' }] as const

export function LogoutBoundary({ report }: Activity) {
  const [mode, setMode] = useState<'session' | 'token'>('session')
  const [clear, setClear] = useState(false)
  const [server, setServer] = useState(false)
  const [seen, setSeen] = useState<string[]>([])

  function apply(nextClear: boolean, nextServer: boolean) {
    const outcome = mode + ':' + nextClear + ':' + nextServer
    const next = [...new Set([...seen, outcome])]
    setClear(nextClear); setServer(nextServer); setSeen(next)
    report(['session:true:false', 'session:true:true', 'token:true:false', 'token:true:true'].every((item) => next.includes(item)))
  }

  return <div className="mx-canvas auth-workbench logout-lab" data-work="logout-boundary">
    <LabHeading label="Logout boundaries" title="Which state actually changes when a user leaves?">
      Use both controls in order for each architecture. Observe local state first, then the server-side state each system owns.
    </LabHeading>
    <Switcher label="Authentication architecture" options={architectures} value={mode} onChange={(next) => { setMode(next); setClear(false); setServer(false); report() }}/>
    <TechnicalPath label="Local and server-side logout effects" nodes={[
      { id: 'local', label: 'Client state', value: clear ? 'Local state cleared' : 'Local state retained', icon: Fingerprint, tone: clear ? 'trusted' : 'identity' },
      { id: 'server', label: mode === 'session' ? 'Session store' : 'Issuer grant', value: server ? 'Server state invalidated' : 'Server state still active', icon: Database, tone: server ? 'trusted' : 'pending', boundary: true },
      { id: 'result', label: 'Later access', value: mode === 'session' ? (server ? 'Session lookup rejected' : 'Session remains valid') : 'Existing access follows verifier policy', icon: ShieldCheck, tone: mode === 'session' && server ? 'trusted' : 'quiet' },
    ]}/>
    <div className="lifetime-actions">
      <button type="button" className="secondary-button" disabled={clear} onClick={() => apply(true, server)}>Clear client state</button>
      <button type="button" className="primary-button" disabled={!clear || server} onClick={() => apply(clear, true)}>{mode === 'session' ? 'Invalidate server session' : 'Withdraw issuer grant'}</button>
    </div>
    {clear && <Feedback title={server ? 'Server state invalidated' : 'Local sign-out only'} tone={server ? 'trusted' : 'pending'}>
      {server ? (mode === 'session' ? 'The server can no longer recover authentication from that session.' : 'Future refresh is denied. Outstanding access is checked independently.')
        : 'This device cleared its local state. The corresponding server session or renewal grant still exists.'}
    </Feedback>}
  </div>
}

const times = [{ id: '1', label: 'Minute 1' }, { id: '4', label: 'Minute 4' }, { id: '5', label: 'Minute 5' }] as const
export function LogoutWindow({ report }: Activity) {
  const [time, setTime] = useState<(typeof times)[number]['id']>('1')
  const [revoked, setRevoked] = useState(false)
  const [tested, setTested] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const access = Number(time) < 5
  function changed() { setTested(false); report() }
  return <div className="mx-canvas auth-workbench logout-lab" data-work="logout-window">
    <LabHeading label="Independent expiry clocks" title="What still works after the issuer withdraws renewal?">
      Measure the baseline, withdraw the renewal grant at minute 1, then compare access just before and exactly at the cutoff.
    </LabHeading>
    <ol className="issuer-timeline" aria-label="Independent access lifetime">
      <li><strong>0 min</strong><span>Access issued</span></li>
      <li data-event={revoked}><strong>1 min</strong><span>{revoked ? 'Renewal withdrawn' : 'Renewal remains active'}</span></li>
      <li><strong>5 min</strong><span>Exclusive access expiry</span></li>
    </ol>
    <Switcher label="Verification time" options={times} value={time} onChange={(next) => { setTime(next); changed() }}/>
    <div className="lifetime-actions">
      <button type="button" className="secondary-button" disabled={revoked || time !== '1'} onClick={() => { setRevoked(true); changed() }}>Withdraw renewal at minute 1</button>
      <button type="button" className="primary-button" onClick={() => {
        const next = [...new Set([...seen, time + ':' + revoked])]
        setSeen(next); setTested(true)
        report(['1:false', '4:true', '5:true'].every((item) => next.includes(item)))
      }}>Evaluate issuer and resource</button>
    </div>
    {tested && <div className="logout-evidence" role="status">
      <div className="lab-inspect"><strong>Issuer renewal</strong><span>{revoked ? 'Renewal denied' : 'Renewal eligible'}</span></div>
      <div className="lab-inspect"><strong>Local resource check</strong><span>{access ? 'Access still valid' : 'Access expired'}</span></div>
    </div>}
  </div>
}

const modes = [{ id: 'local', label: 'Local validation only' }, { id: 'shared', label: 'Require current revocation' }] as const
const health = [{ id: 'listed', label: 'Verified token listed' }, { id: 'absent', label: 'Verified token not listed' }, { id: 'unavailable', label: 'Revocation store unavailable' }] as const
export function LogoutDenyList({ report }: Activity) {
  const [mode, setMode] = useState<'local' | 'shared'>('local')
  const [store, setStore] = useState<(typeof health)[number]['id']>('listed')
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const accepted = mode === 'local' || store === 'absent'
  const unavailable = mode === 'shared' && store === 'unavailable'
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench logout-lab" data-work="logout-denylist">
    <LabHeading label="Revocation dependency" title="Does this resource server know the current decision?">
      Compare local validation with a required current-state check. Inspect a listed token, an unlisted token and an unavailable store.
    </LabHeading>
    <Switcher label="Resource validation policy" options={modes} value={mode} onChange={(next) => { setMode(next); changed() }}/>
    {mode === 'shared' && <Switcher label="Current lookup result" options={health} value={store} onChange={(next) => { setStore(next); changed() }}/>}
    <TechnicalPath label="Resource policy decision" nodes={[
      { id: 'validation', label: 'Verified claims', value: 'Signature and lifetime valid', icon: Clock3, tone: 'trusted' },
      { id: 'store', label: 'Shared revocation', value: !checked ? 'Pending' : mode === 'local' ? 'Skipped by policy' : store === 'listed' ? 'Listed' : store === 'absent' ? 'Not listed' : 'No trusted answer', icon: Database, tone: unavailable ? 'rejected' : 'pending', boundary: true },
      { id: 'decision', label: 'Resource decision', value: !checked ? 'Pending' : accepted ? 'Access permitted' : unavailable ? 'Temporary unavailability' : 'Access rejected', icon: ShieldCheck, tone: !checked ? 'quiet' : accepted ? 'trusted' : 'rejected' },
    ]}/>
    <button type="button" className="primary-button" onClick={() => {
      const next = [...new Set([...seen, mode === 'local' ? 'local' : store])]
      setSeen(next); setChecked(true)
      report(['local', 'listed', 'absent', 'unavailable'].every((item) => next.includes(item)))
    }}>Evaluate resource policy</button>
    {checked && <Feedback title={unavailable ? 'Access withheld while lookup is unavailable' : accepted ? 'Resource permitted access' : 'Revocation check denied access'} tone={accepted ? 'trusted' : 'rejected'}>
      {unavailable ? 'This sensitive resource requires a current answer. It reports controlled temporary unavailability.'
        : mode === 'local' ? 'The local policy has no current revocation input.' : 'The resource applies the issuer-scoped lookup result before responding.'}
    </Feedback>}
  </div>
}

const scopes = [{ id: 'device', label: 'This device only' }, { id: 'account', label: 'All devices for this account' }] as const
const sessions = [
  { id: 'current', label: 'Ada · current laptop' }, { id: 'other', label: 'Ada · independent phone' }, { id: 'separate', label: 'Ben · separate account' },
] as const
export function LogoutScope({ report }: Activity) {
  const [scope, setScope] = useState<'device' | 'account'>('device')
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  return <div className="mx-canvas auth-workbench logout-lab" data-work="logout-scope">
    <LabHeading label="Scope preview" title="Which renewal grants belong to the selected logout?">
      Compare both scopes with two independent grants for Ada and a control grant for Ben. The issuer supplies the trusted account association.
    </LabHeading>
    <Switcher label="Logout scope" options={scopes} value={scope} onChange={(next) => { setScope(next); setChecked(false); report() }}/>
    <ul className="auth-tests" aria-label="Fictional issuer grant outcomes">{sessions.map(({ id, label }) => {
      const withdrawn = id === 'current' || (scope === 'account' && id === 'other')
      return <li key={id}><span>{label}</span><span>Renewal</span><strong>{!checked ? 'Awaiting application' : withdrawn ? 'Withdrawn' : 'Still eligible'}</strong></li>
    })}</ul>
    <button type="button" className="primary-button" onClick={() => {
      const next = [...new Set([...seen, scope])]
      setSeen(next); setChecked(true)
      report(next.length === scopes.length)
    }}>Apply logout scope</button>
    {checked && <Feedback title={scope === 'device' ? 'Only the current grant was withdrawn' : 'All Ada grants were withdrawn'} tone="trusted">
      Ben remains eligible. The action does not change the policy for outstanding access.
    </Feedback>}
  </div>
}

const events = [{ id: 'disable', label: 'Account disabled' }, { id: 'password', label: 'Password changed' }] as const
export function LogoutAccountReview({ report }: Activity) {
  const [event, setEvent] = useState<'disable' | 'password'>('disable')
  const [issuer, setIssuer] = useState(false)
  const [resource, setResource] = useState(false)
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const ready = issuer && (event === 'disable' ? resource : !resource)
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench logout-lab" data-work="logout-review">
    <LabHeading label="Account incident review" title="Keep the promises of two different account policies">
      Disablement must stop renewal and current access. For password change this product withdraws renewal, while existing access expires normally. Verify both outcomes with the applicable controls.
    </LabHeading>
    <Switcher label="Account event" options={events} value={event} onChange={(next) => { setEvent(next); setIssuer(false); setResource(false); changed() }}/>
    <div className="auth-controls">
      <label><input type="checkbox" checked={issuer} onChange={(e) => { setIssuer(e.target.checked); changed() }}/> Deny renewal for this account at the issuer</label>
      <label><input type="checkbox" checked={resource} onChange={(e) => { setResource(e.target.checked); changed() }}/> Enforce the account event on current access</label>
    </div>
    {checked && <div className="logout-evidence" aria-label="Account policy outcomes">
      <div className="lab-inspect"><strong>Renewal on both devices</strong><span>{issuer ? 'Denied' : 'Still eligible'}</span></div>
      <div className="lab-inspect"><strong>Resource check before expiry</strong><span>{resource ? 'Access denied by current policy' : 'Access remains governed by expiry'}</span></div>
    </div>}
    <button type="button" className="primary-button" onClick={() => {
      const next = [...new Set([...seen, ready ? event : 'incomplete'])]
      setSeen(next); setChecked(true)
      report(['disable', 'password', 'incomplete'].every((item) => next.includes(item)))
    }}>Verify account policy</button>
    {checked && <Feedback title={ready ? 'Account event contract verified' : 'Account event contract incomplete'} tone={ready ? 'trusted' : 'pending'}>
      {ready ? 'The issuer and resource outcomes match the selected product promise.'
        : 'Review new renewal and existing access independently against this event’s stated requirements.'}
    </Feedback>}
  </div>
}
