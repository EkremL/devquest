import { useState } from 'react'
import { Braces, Globe, Network, Server, ShieldCheck } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './cors-lab.css'

type Activity = { report: ReportActivity }
const desk = 'https://desk.example'
const api = 'https://api.example'
const requestTypes = [
  { id: 'simple', label: 'GET without custom headers', method: 'GET', headers: '' },
  { id: 'json', label: 'POST JSON with X-Request-Id', method: 'POST', headers: 'content-type, x-request-id' },
] as const

export function CorsOrigin({ report }: Activity) {
  const [target, setTarget] = useState(desk + '/api/tasks')
  const [observed, setObserved] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const origin = new URL(target).origin
  function inspect() {
    const next = [...new Set([...observed, origin])]
    setObserved(next); setChecked(true); report(next.length === 4)
  }
  return <div className="mx-canvas cors-lab" data-work="cors-origin">
    <LabHeading label="Origin comparator" title="Which URL crosses the browser boundary?">
      Check each destination. The page origin stays fixed. Compare the scheme, host and port in the trace.
    </LabHeading>
    <label className="cors-select">Destination URL
      <select value={target} onChange={event => { setTarget(event.target.value); setChecked(false); report() }}>
        <option value={desk + '/api/tasks'}>Change path only</option>
        <option value={api + '/api/tasks'}>Change host</option>
        <option value="http://desk.example/api/tasks">Change scheme</option>
        <option value="https://desk.example:8443/api/tasks">Change port</option>
      </select>
    </label>
    <div className="cors-origins" aria-label="Origin tuple comparison">{[desk, origin].map((value, index) => {
      const parsed = new URL(value)
      return <dl key={index}><div><dt>{index === 0 ? 'Page origin' : 'Target origin'}</dt><dd>{value}</dd></div>
        <div><dt>Scheme</dt><dd>{parsed.protocol.slice(0, -1)}</dd></div>
        <div><dt>Host</dt><dd>{parsed.hostname}</dd></div>
        <div><dt>Port</dt><dd>{parsed.port || (parsed.protocol === 'https:' ? '443' : '80')}</dd></div>
      </dl>
    })}</div>
    <button className="primary-button" type="button" onClick={inspect}>Compare origins</button>
    {checked && <Feedback title={origin === desk ? 'Same origin' : 'Cross origin'} tone={origin === desk ? 'trusted' : 'identity'}>
      {origin === desk ? 'The path is outside the origin tuple.' : 'The tuple differs. CORS governs sharing for a cross-origin fetch in CORS mode. HTTPS to HTTP may also be blocked by mixed-content rules.'}
    </Feedback>}
  </div>
}

export function CorsTrace({ report }: Activity) {
  const [kind, setKind] = useState<(typeof requestTypes)[number]['id']>('simple')
  const [stage, setStage] = useState(0)
  const [observed, setObserved] = useState<string[]>([])
  const request = requestTypes.find(type => type.id === kind)!
  const preflight = kind === 'json'
  const lastStage = preflight ? 3 : 2
  return <div className="mx-canvas cors-lab" data-work="cors-trace">
    <LabHeading label="Request transcript" title="Step through the interaction on the wire">
      Trace both requests against a fixture that allows the page origin and the JSON write. No preflight cache entry exists.
    </LabHeading>
    <Switcher label="Request shape" value={kind} options={requestTypes} onChange={next => { setKind(next); setStage(0); report() }}/>
    <ol className="cors-transcript" aria-label="Modeled request exchange">
      {preflight && <li data-active={stage >= 1}><strong>Browser → CORS processor</strong>
        <pre>{stage >= 1 ? 'OPTIONS /api/tasks\nOrigin: ' + desk + '\nAccess-Control-Request-Method: POST\nAccess-Control-Request-Headers: ' + request.headers : 'Waiting for preflight'}</pre>
      </li>}
      {preflight && <li data-active={stage >= 2}><strong>CORS processor → browser</strong>
        <pre>{stage >= 2 ? 'HTTP 200\nAccess-Control-Allow-Origin: ' + desk + '\nAccess-Control-Allow-Methods: POST\nAccess-Control-Allow-Headers: ' + request.headers : 'Waiting for permission'}</pre>
      </li>}
      <li data-active={stage >= lastStage - (preflight ? 0 : 1)}><strong>Browser → application</strong>
        <pre>{stage >= lastStage - (preflight ? 0 : 1) ? request.method + ' /api/tasks\nOrigin: ' + desk : 'Waiting for actual request'}</pre>
      </li>
      <li data-active={stage >= lastStage}><strong>Application → browser</strong>
        <pre>{stage >= lastStage ? 'HTTP 200\nAccess-Control-Allow-Origin: ' + desk : 'Waiting for readable response'}</pre>
      </li>
    </ol>
    <button type="button" className="primary-button" disabled={stage === lastStage} onClick={() => {
      const nextStage = stage + 1
      const next = nextStage === lastStage ? [...new Set([...observed, kind])] : observed
      setStage(nextStage); setObserved(next); report(next.length === requestTypes.length)
    }}>Advance request trace</button>
    {stage === lastStage && <Feedback title={preflight ? 'Preflight and actual request completed' : 'Actual request sent directly'} tone="trusted">
      The page can read the response because the actual response carries the matching origin. The transcript assumes application checks succeed.
    </Feedback>}
  </div>
}

const policyChecks = [
  { id: 'origin', label: 'Allow desk.example', header: 'Access-Control-Allow-Origin' },
  { id: 'method', label: 'Allow POST', header: 'Access-Control-Allow-Methods' },
  { id: 'header', label: 'Allow X-Request-Id', header: 'Access-Control-Allow-Headers' },
] as const
export function CorsPolicy({ report }: Activity) {
  const [policy, setPolicy] = useState({ origin: false, method: false, header: false })
  const [failures, setFailures] = useState<string[]>([])
  const [tested, setTested] = useState(false)
  const missing = policyChecks.find(rule => !policy[rule.id])
  return <div className="mx-canvas cors-lab" data-work="cors-policy">
    <LabHeading label="Policy workbench" title="Match the browser’s request to three independent allowlists">
      Diagnose the first missing rule, add it and try again. The request is POST with a text/plain body and one custom header. Credential mode is omit.
    </LabHeading>
    <div className="cors-rules">
      {policyChecks.map(rule => <label key={rule.id}><input type="checkbox" checked={policy[rule.id]} onChange={event => {
        setPolicy({ ...policy, [rule.id]: event.target.checked }); setTested(false); report()
      }}/><span>{rule.label}<code>{rule.header}</code></span></label>)}
    </div>
    <button className="primary-button" type="button" onClick={() => {
      const next = missing ? [...new Set([...failures, missing.id])] : failures
      setFailures(next); setTested(true); report(!missing && next.length === policyChecks.length)
    }}>Check preflight policy</button>
    {tested && <Feedback title={missing ? 'Review ' + missing.header : 'All three policy checks passed'} tone={missing ? 'rejected' : 'trusted'}>
      {missing ? 'The modeled browser stops before sending POST. Update the related rule and check again.' : 'The browser can send POST. The actual response must still pass CORS.'}
    </Feedback>}
  </div>
}

const responseOrigins = [{ id: 'exact', label: 'Exact page origin' }, { id: 'any', label: 'Wildcard origin' }] as const
export function CorsCredentials({ report }: Activity) {
  const [origin, setOrigin] = useState<'exact' | 'any'>('any')
  const [credentials, setCredentials] = useState(false)
  const [allow, setAllow] = useState(false)
  const [tested, setTested] = useState(false)
  const [observed, setObserved] = useState<string[]>([])
  const readable = !credentials || (origin === 'exact' && allow)
  return <div className="mx-canvas cors-lab" data-work="cors-credentials">
    <LabHeading label="Response sharing" title="A response arrived. May the page read it?">
      Test a wildcard with credentials omitted, then with include. Switch to an exact origin and compare the result with and without credential permission.
    </LabHeading>
    <Switcher label="Allow-Origin response value" options={responseOrigins} value={origin} onChange={next => { setOrigin(next); setTested(false); report() }}/>
    <div className="cors-rules">
      <label><input type="checkbox" checked={credentials} onChange={event => { setCredentials(event.target.checked); setTested(false); report() }}/>Fetch credentials include</label>
      <label><input type="checkbox" checked={allow} onChange={event => { setAllow(event.target.checked); setTested(false); report() }}/>Send Access-Control-Allow-Credentials: true</label>
    </div>
    <div className="cors-response"><Braces size={20} aria-hidden="true"/><pre>{'Access-Control-Allow-Origin: ' + (origin === 'any' ? '*' : desk) +
      (allow ? '\nAccess-Control-Allow-Credentials: true' : '')}</pre></div>
    <button type="button" className="primary-button" onClick={() => {
      const item = !credentials && origin === 'any' ? 'public' : credentials && origin === 'any' ? 'wildcard' : credentials && allow ? 'shared' : 'needs-permission'
      const next = !credentials && origin === 'exact' ? observed : [...new Set([...observed, item])]
      setObserved(next); setTested(true); report(next.length === 4)
    }}>Check response exposure</button>
    {tested && <Feedback title={readable ? 'Response shared with the page' : 'Browser withholds the response'} tone={readable ? 'trusted' : 'rejected'}>
      {!credentials ? 'A credential-omitting read may use a wildcard if the endpoint is intentionally public.'
        : origin === 'any' ? 'Credential mode include requires an explicit matching origin, even if no cookie was available.'
        : allow ? 'The response satisfies both CORS header checks. Cookie transport and backend authorization follow their own policies.'
        : 'The response needs Access-Control-Allow-Credentials: true to be shared when credential mode is include.'}
    </Feedback>}
  </div>
}

const environments = [{ id: 'dev', label: 'Development UI' }, { id: 'prod', label: 'Production UI' }] as const
export function CorsRelease({ report }: Activity) {
  const [environment, setEnvironment] = useState<'dev' | 'prod'>('prod')
  const [policy, setPolicy] = useState<'dev' | 'prod'>('dev')
  const [first, setFirst] = useState(false)
  const [auth, setAuth] = useState(false)
  const [tested, setTested] = useState(false)
  const [verified, setVerified] = useState<string[]>([])
  const permitted = first && environment === policy
  function change() { setTested(false); report() }
  return <div className="mx-canvas cors-lab" data-work="cors-final">
    <LabHeading label="Deployment incident" title="Restore the client’s read without relaxing endpoint security">
      Run a preflight and two actual-request checks. Select the correct allowlist for both environments, process CORS early and keep the actual request authenticated.
    </LabHeading>
    <Switcher label="Calling environment" options={environments} value={environment} onChange={next => { setEnvironment(next); change() }}/>
    <label className="cors-select">Deployed origin allowlist
      <select value={policy} onChange={event => { setPolicy(event.target.value === 'prod' ? 'prod' : 'dev'); change() }}>
        <option value="dev">http://localhost:5173</option>
        <option value="prod">{desk}</option>
      </select>
    </label>
    <div className="cors-rules">
      <label><input type="checkbox" checked={first} onChange={event => { setFirst(event.target.checked); change() }}/>Process CORS before requiring a session</label>
      <label><input type="checkbox" checked={auth} onChange={event => { setAuth(event.target.checked); change() }}/>Require authentication on the actual request</label>
    </div>
    <TechnicalPath label="Preflight and application gates" nodes={[
      { id:'browser', label:'Browser', value:'OPTIONS · no session cookie', icon:Globe, tone:'identity' },
      { id:'cors', label:'CORS processing', value: !tested ? 'Awaiting trace' : !first ? 'Authentication rejected OPTIONS' : permitted ? 'Origin allowed' : 'Origin denied', icon:Network, tone:!tested ? 'quiet' : permitted ? 'trusted' : 'rejected', boundary:true },
      { id:'server', label:'Actual request', value: !tested ? 'Awaiting trace' : !permitted ? 'Skipped' : auth ? '401 without session · 200 with session' : 'Review required · no session gate', icon:Server, tone:tested && permitted && auth ? 'trusted' : 'quiet' },
      { id:'check', label:'Read result', value:tested && permitted && auth ? 'Allowed client and valid session' : 'Release gate pending', icon:ShieldCheck, tone:tested && permitted && auth ? 'trusted' : 'pending' },
    ]}/>
    <button type="button" className="primary-button" onClick={() => {
      const next = permitted && auth ? [...new Set([...verified, environment])] : verified
      setVerified(next); setTested(true); report(next.length === environments.length)
    }}>Run browser and server checks</button>
    {tested && <Feedback title={permitted && auth ? 'Environment checks passed' : 'Deployment needs repair'} tone={permitted && auth ? 'trusted' : 'rejected'}>
      {!first ? 'The preflight does not carry the session cookie. Process CORS before session checks.' : !permitted
        ? 'The calling origin does not match the deployed allowlist.' : !auth ? 'The CORS decision does not establish a principal. Keep the authentication check on the actual request.'
        : 'The preflight succeeds, the anonymous request receives 401, and the authenticated request returns a readable 200 under this fixture policy.'}
    </Feedback>}
  </div>
}
