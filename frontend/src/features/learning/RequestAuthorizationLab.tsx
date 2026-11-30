import { useState } from 'react'
import { ArrowDown, ArrowUp, GitBranch, Globe, LockKeyhole } from 'lucide-react'
import { CodeSample } from './CodeSample'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './authorization-lab.css'
import './authorization-boundaries.css'

type Activity = { report: ReportActivity }

const entryPaths = [{ id: 'status', label: 'GET /status' }, { id: 'account', label: 'GET /account/settings' }] as const
export function RequestGate({ report }: Activity) {
  const [route, setRoute] = useState<'status' | 'account'>('status')
  const [verified, setVerified] = useState(false)
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const allowed = route === 'status' || verified
  const rule = route === 'status' ? 'permitAll()' : 'authenticated()'
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench request-workbench" data-work="request-gate">
    <LabHeading label="Request entry" title="Which request needs an established caller?">
      Compare anonymous status and settings requests, then replay settings with an authenticated caller. The selected chain and its authorization stage are already active.
    </LabHeading>
    <Switcher label="Request target" options={entryPaths} value={route} onChange={(next) => { setRoute(next); changed() }}/>
    <label className="auth-toggle"><input type="checkbox" checked={verified} onChange={(event) => { setVerified(event.target.checked); changed() }}/> Authentication was established upstream</label>
    <TechnicalPath label="Request authorization handoff" nodes={[
      { id: 'request', label: 'Incoming request', value: route === 'status' ? 'GET /status' : 'GET /account/settings', icon: Globe, tone: 'identity' },
      { id: 'match', label: 'First matching rule', value: checked ? rule : 'Awaiting dispatch', icon: GitBranch, boundary: true, tone: checked ? 'trusted' : 'quiet' },
      { id: 'decision', label: 'Authorization filter', value: checked ? (allowed ? 'Continue to handler' : 'Stop · challenge') : 'Awaiting decision', icon: LockKeyhole, tone: checked ? (allowed ? 'trusted' : 'rejected') : 'quiet' },
    ]}/>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      const next = [...new Set([...seen, route + ':' + verified])]
      setSeen(next)
      report(['status:false', 'account:false', 'account:true'].every((entry) => next.includes(entry)))
    }}>Dispatch request fixture</button>
    {checked && <Feedback title={allowed ? '200 · handler reached' : '401 · authentication required'} tone={allowed ? 'trusted' : 'rejected'}>
      {route === 'status' ? 'The public status rule places no identity requirement on this operation.' : allowed
        ? 'The settings rule passed on established identity. The handler still resolves whose settings to return.'
        : 'The protected rule required established identity and this fixture supplied none.'}
    </Feedback>}
  </div>
}

const verbs = [{ id: 'get', label: 'GET' }, { id: 'patch', label: 'PATCH' }] as const
const grants = [{ id: 'read', label: 'work:read' }, { id: 'edit', label: 'work:edit' }] as const
export function RequestMethod({ report }: Activity) {
  const [verb, setVerb] = useState<'get' | 'patch'>('get')
  const [grant, setGrant] = useState<'read' | 'edit'>('read')
  const [prediction, setPrediction] = useState('')
  const [result, setResult] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const required = verb === 'get' ? 'read' : 'edit'
  const allowed = grant === required
  function changed() { setPrediction(''); setResult(false); report() }
  return <div className="mx-canvas auth-workbench request-workbench" data-work="request-method">
    <LabHeading label="Method comparison" title="Same path. Does the read grant cover a change?">
      Predict and compare GET with a read grant, PATCH with only read, and PATCH with edit. The verified caller and path stay constant, and the fixture assumes other protections already passed.
    </LabHeading>
    <div className="boundary-pair">
      <div><strong>Request /work/items</strong><Switcher label="HTTP method" options={verbs} value={verb} onChange={(next) => { setVerb(next); changed() }}/></div>
      <div><strong>Current Authentication</strong><Switcher label="Exact authority" options={grants} value={grant} onChange={(next) => { setGrant(next); changed() }}/></div>
    </div>
    <label className="boundary-select">Predict authorization <select value={prediction} onChange={(event) => { setPrediction(event.target.value); setResult(false); report() }}>
      <option value="">Choose an outcome</option><option value="allow">Allow</option><option value="deny">Deny</option>
    </select></label>
    <button className="primary-button" type="button" disabled={!prediction} onClick={() => {
      setResult(true)
      const key = verb + ':' + grant
      const next = (prediction === 'allow') === allowed ? [...new Set([...seen, key])] : seen
      setSeen(next)
      report(['get:read', 'patch:read', 'patch:edit'].every((entry) => next.includes(entry)))
    }}>Check method decision</button>
    {result && <Feedback title={allowed ? 'Operation authorized' : 'Operation denied'} tone={allowed ? 'trusted' : 'rejected'}>
      {((prediction === 'allow') === allowed ? 'Prediction matched. ' : 'Try your prediction again. ') +
        verb.toUpperCase() + ' selects work:' + required + ', and the current grant is work:' + grant + '.'}
    </Feedback>}
  </div>
}

const routeRules = {
  general: { pattern: 'GET /work/**', grant: 'work:read' },
  manager: { pattern: 'GET /work/manage', grant: 'ROLE_MANAGER' },
  admin: { pattern: 'GET /work/admin', grant: 'ROLE_ADMIN' },
}
type Rule = keyof typeof routeRules
const routeOrder: Rule[] = ['general', 'manager', 'admin']
const routeFixtures = [{ id: 'manager', label: 'Manager · management queue' }, { id: 'admin', label: 'Admin · administration' }, { id: 'manager-admin', label: 'Manager · administration' }] as const
type RouteFixture = (typeof routeFixtures)[number]['id']

function matchesFirst(order: Rule[], fixture: RouteFixture) {
  return order.find((key) => key === 'general' || key === (fixture === 'manager' ? 'manager' : 'admin')) ?? 'general'
}

export function RequestOrder({ report }: Activity) {
  const [order, setOrder] = useState(routeOrder)
  const [fixture, setFixture] = useState<RouteFixture>('manager')
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const selected = matchesFirst(order, fixture)
  const actualGrant = fixture === 'admin' ? 'ROLE_ADMIN' : 'ROLE_MANAGER'
  const allowed = actualGrant === routeRules[selected].grant
  function changed() { setChecked(false); report() }
  function move(index: number, direction: number) {
    const adjusted = [...order]
    const position = index + direction
    adjusted[index] = order[position]
    adjusted[position] = order[index]
    setOrder(adjusted)
    changed()
  }

  return <div className="mx-canvas auth-workbench request-workbench" data-work="request-order">
    <LabHeading label="Rule order debugger" title="The correct authority is present. Find the wrong matching rule.">
      Trace the manager denial before changing order. Then move specialized rules above the general rule and probe all three fixtures.
    </LabHeading>
    <Switcher label="Trace fixture" options={routeFixtures} value={fixture} onChange={(next) => { setFixture(next); changed() }}/>
    <ol className="boundary-stack" aria-label="Request authorization evaluation order">
      {order.map((key, index) => <li key={key} data-current={checked && key === selected}>
        <div className="boundary-rule">
          <div><strong>{routeRules[key].pattern}</strong><code>{routeRules[key].grant}</code>
            {checked && key === selected && <span>Selected rule</span>}</div>
          <div className="boundary-arrows">
            <button type="button" aria-label={'Move ' + key + ' rule up'} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={19} aria-hidden="true"/></button>
            <button type="button" aria-label={'Move ' + key + ' rule down'} disabled={index === order.length - 1} onClick={() => move(index, 1)}><ArrowDown size={19} aria-hidden="true"/></button>
          </div>
        </div>
      </li>)}
    </ol>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      const key = fixture + ':' + selected
      const repaired = order.at(-1) === 'general'
      const next = (fixture === 'manager' && selected === 'general') || repaired ? [...new Set([...seen, key])] : seen
      setSeen(next)
      report(repaired && ['manager:general', 'manager:manager', 'admin:admin', 'manager-admin:admin'].every((entry) => next.includes(entry)))
    }}>Trace first matching rule</button>
    {checked && <Feedback title={allowed ? 'Selected rule allowed the caller' : 'Selected rule denied the caller'} tone={allowed ? 'trusted' : 'rejected'}>
      {routeRules[selected].pattern + ' selected ' + routeRules[selected].grant + '. The caller has ' + actualGrant + '. No later rule runs for this request.'}
    </Feedback>}
  </div>
}

const uncovered = [{ id: 'path', label: 'GET /unlisted' }, { id: 'method', label: 'DELETE /work/items' }] as const
export function RequestFallback({ report }: Activity) {
  const [fixture, setFixture] = useState<'path' | 'method'>('path')
  const [explicit, setExplicit] = useState(false)
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  function changed() { setChecked(false); report() }

  return <div className="mx-canvas auth-workbench request-workbench" data-work="request-fallback">
    <LabHeading label="Route inventory" title="Can you tell why an unlisted request stopped?">
      Inspect an unmatched request, add an explicit deny fallback, then verify the uncovered path and verb. This fixture uses a verified caller.
    </LabHeading>
    <Switcher label="Unlisted request" options={uncovered} value={fixture} onChange={(next) => { setFixture(next); changed() }}/>
    <label className="auth-toggle"><input type="checkbox" checked={explicit} onChange={(event) => { setExplicit(event.target.checked); changed() }}/> Add explicit anyRequest().denyAll()</label>
    <CodeSample language="java" wrap text={'auth.requestMatchers(HttpMethod.GET, "/work/items")\n    .hasAuthority("work:read")' + (explicit ? '\n    .anyRequest().denyAll();' : ';')}/>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      const next = [...new Set([...seen, explicit ? fixture : 'unmatched'])]
      setSeen(next)
      report(['unmatched', 'path', 'method'].every((entry) => next.includes(entry)))
    }}>Verify unlisted request</button>
    {checked && <Feedback title={explicit ? '403 · explicit fallback denied' : '403 · no rule matched'} tone={explicit ? 'trusted' : 'pending'}>
      {explicit ? 'The configured fallback owns the denial, so the expected contract is visible in the route policy.'
        : 'The delegating manager in this fixture denied the unmatched request. A named fallback makes that intent explicit in the configuration.'}
    </Feedback>}
  </div>
}

const releaseCases = [
  { title: 'GET /status · anonymous', expected: 200 },
  { title: 'GET /account/settings · anonymous', expected: 401 },
  { title: 'GET /work/manage · manager', expected: 200 },
  { title: 'GET /work/admin · manager', expected: 403 },
  { title: 'GET /work/admin · administrator', expected: 200 },
  { title: 'PATCH /work/items · read only', expected: 403 },
  { title: 'PATCH /work/items · edit only', expected: 200 },
  { title: 'DELETE /work/items · authenticated', expected: 403 },
] as const

export function RequestRegression({ report }: Activity) {
  const [specific, setSpecific] = useState(false)
  const [split, setSplit] = useState(false)
  const [checked, setChecked] = useState(false)
  const [sawFailure, setSawFailure] = useState(false)
  const actual = [200, 401, specific ? 200 : 403, 403, specific ? 200 : 403, 403, split ? 200 : 403, 403]
  const ready = specific && split
  function changed() { setChecked(false); report() }

  return <div className="mx-canvas auth-workbench request-workbench" data-work="request-regression">
    <LabHeading label="Release verification" title="Prove that the configuration allows intended operations and denies the rest">
      Run the baseline regression. Repair ordering and the missing edit rule while retaining the public, identity-only and default-deny contract.
    </LabHeading>
    <div className="auth-controls">
      <label><input type="checkbox" checked={specific} onChange={(event) => { setSpecific(event.target.checked); changed() }}/> Evaluate manager and admin routes before the broad read rule</label>
      <label><input type="checkbox" checked={split} onChange={(event) => { setSplit(event.target.checked); changed() }}/> Install the PATCH rule with its own edit grant</label>
    </div>
    <ul className="auth-tests" aria-label="Request regression outcomes">{releaseCases.map(({ title, expected }, index) =>
      <li key={title}><span>{title}</span><span>Expect {expected}</span><strong data-allowed={checked && actual[index] === expected}>
        {checked ? actual[index] + ' · ' + (actual[index] === expected ? 'Pass' : 'Mismatch') : 'Pending'}
      </strong></li>)}</ul>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      if (!ready) setSawFailure(true)
      report(sawFailure && ready)
    }}>Run request regression</button>
    {checked && <Feedback title={ready ? 'Request contract verified' : 'Request contract blocked'} tone={ready ? 'trusted' : 'rejected'}>
      {ready ? 'Every approved operation passed. The anonymous settings request was challenged, and unauthorized or unlisted operations stopped.'
        : [specific ? '' : 'The broad GET rule takes precedence over role checks.', split ? '' : 'PATCH still has no matching edit rule.'].filter(Boolean).join(' ')}
    </Feedback>}
  </div>
}
