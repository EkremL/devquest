import { useState } from 'react'
import { ArrowDown, Database, Fingerprint, KeyRound, ShieldCheck } from 'lucide-react'
import { CodeSample } from './CodeSample'
import { Feedback, LabHeading, Switcher } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './authorization-lab.css'

type Activity = { report: ReportActivity }
const sources = [{ id: 'db', label: 'Verified database account' }, { id: 'jwt', label: 'Verified JWT' }] as const
type Source = (typeof sources)[number]['id']
const sourceValues = { db: 'reviewer-v1', jwt: 'work:read' }
const legacy = { db: 'ROLE_REVIEWER', jwt: 'SCOPE_work:read' }
const internal = 'work:read'

export function AuthoritySnapshot({ report }: Activity) {
  const [source, setSource] = useState<Source>('db')
  const [field, setField] = useState<'principal' | 'authority' | 'candidate'>('candidate')
  const [seen, setSeen] = useState<string[]>([])
  const value = field === 'principal' ? 'nora' : field === 'authority' ? legacy[source] : sourceValues[source]
  const SourceIcon = source === 'db' ? Database : KeyRound
  function inspect(id: typeof field) {
    const next = [...new Set([...seen, id === 'principal' ? id : source + ':' + id])]
    setField(id)
    setSeen(next)
    report(['principal', 'db:authority', 'jwt:authority'].every((key) => next.includes(key)))
  }

  return <div className="mx-canvas auth-workbench authority-workbench" data-work="authority-snapshot">
    <LabHeading label="Authentication inspector" title="Same principal. What will the decision manager actually read?">
      Open each source’s getAuthorities() value and inspect the verified principal once. Source inputs and the projected authority are shown separately.
    </LabHeading>
    <Switcher label="Authenticated source" options={sources} value={source} onChange={(value) => { setSource(value); setField('candidate'); report() }}/>
    <div className="authority-object">
      <button type="button" aria-pressed={field === 'candidate'} onClick={() => inspect('candidate')}>
        <SourceIcon size={20} aria-hidden="true"/><strong>Source value</strong><span>{source === 'db' ? 'Stored assignment' : 'Verified scope claim'}</span>
      </button>
      <div className="authority-object-edge"><ArrowDown size={18} aria-hidden="true"/> {source === 'db' ? 'Account projection' : 'JWT conversion'}</div>
      <fieldset>
        <legend>Authenticated result</legend>
        <button type="button" aria-pressed={field === 'principal'} onClick={() => inspect('principal')}>
          <Fingerprint size={20} aria-hidden="true"/><strong>getPrincipal()</strong><span>Verified identity</span>
        </button>
        <button type="button" aria-pressed={field === 'authority'} onClick={() => inspect('authority')}>
          <ShieldCheck size={20} aria-hidden="true"/><strong>getAuthorities()</strong><span>Effective grants</span>
        </button>
      </fieldset>
    </div>
    <dl className="authority-inspect" aria-live="polite">
      <div><dt>Selected value</dt><dd><code>{value}</code></dd></div>
      <div><dt>Meaning</dt><dd>{field === 'authority' ? 'The exact grant visible to authorization.' : field === 'principal' ? 'The subject established by successful authentication.' : 'Input to the trusted application mapping.'}</dd></div>
    </dl>
  </div>
}

const rules = [{ id: 'role', label: 'hasRole' }, { id: 'exact', label: 'hasAuthority' }] as const
const ruleArguments = {
  role: ['REVIEWER', 'AUDITOR'],
  exact: ['REVIEWER', 'ROLE_REVIEWER', 'work:read', 'Work:Read'],
}

export function AuthorityComparator({ report }: Activity) {
  const [rule, setRule] = useState<'role' | 'exact'>('role')
  const [argument, setArgument] = useState('REVIEWER')
  const [step, setStep] = useState(0)
  const [seen, setSeen] = useState<string[]>([])
  const required = rule === 'role' ? 'ROLE_' + argument : argument
  const allowed = ['ROLE_REVIEWER', internal].includes(required)
  function changed() { setStep(0); report() }

  return <div className="mx-canvas auth-workbench authority-workbench" data-work="authority-compare">
    <LabHeading label="Rule debugger" title="Follow a role argument through the configured authorization gate">
      Trace hasRole with REVIEWER, then compare hasAuthority with REVIEWER and ROLE_REVIEWER against the same grants.
    </LabHeading>
    <div className="authority-split">
      <div className="authority-controls">
        <Switcher label="Selected rule" options={rules} value={rule} onChange={(value) => { setRule(value); setArgument('REVIEWER'); changed() }}/>
        <label>Rule argument <select value={argument} onChange={(event) => { setArgument(event.target.value); changed() }}>
          {ruleArguments[rule].map((item) => <option key={item}>{item}</option>)}
        </select></label>
        <CodeSample language="java" wrap text={`rule.${rule === 'role' ? 'hasRole' : 'hasAuthority'}("${argument}");`}/>
      </div>
      <dl className="authority-inspect" aria-live="polite">
        <div><dt>Granted strings</dt><dd><code>ROLE_REVIEWER</code><code>work:read</code></dd></div>
        <div><dt>Required string</dt><dd>{step ? <code>{required}</code> : 'Awaiting rule resolution'}</dd></div>
      </dl>
    </div>
    <button className="primary-button" type="button" disabled={step === 2} onClick={() => {
      if (!step) { setStep(1); report(); return }
      const next = [...new Set([...seen, rule + ':' + argument])]
      setSeen(next); setStep(2)
      report(['role:REVIEWER', 'exact:REVIEWER', 'exact:ROLE_REVIEWER'].every((key) => next.includes(key)))
    }}>{step ? 'Compare granted strings' : 'Resolve the requirement'}</button>
    {step === 2 && <Feedback title={allowed ? 'Exact grant matched' : 'Required string missing'} tone={allowed ? 'trusted' : 'rejected'}>
      {allowed ? 'The manager found the resolved string on this Authentication.'
        : 'The caller is verified. The check denied access because none of the effective grants equals the requirement.'}
    </Feedback>}
  </div>
}

export function RolePermissionProjection({ report }: Activity) {
  const [read, setRead] = useState(false)
  const [publish, setPublish] = useState(false)
  const [checked, setChecked] = useState(false)
  const [observed, setObserved] = useState(false)
  const grants = ['ROLE_REVIEWER', ...(read ? [internal] : []), ...(publish ? ['work:publish'] : [])]
  function changed() { setChecked(false); report() }

  return <div className="mx-canvas auth-workbench authority-workbench" data-work="authority-projection">
    <LabHeading label="Permission projection" title="Keep the role marker and grant only the job's approved operation">
      Project the existing role to see the baseline. Reviewers need to read work, while publication belongs to a different assignment. Build and test the smallest grant set.
    </LabHeading>
    <div className="authority-split">
      <div className="auth-controls" aria-label="Reviewer grant mapping">
        <label><input type="checkbox" checked={read} onChange={(event) => { setRead(event.target.checked); changed() }}/> Map role to work:read</label>
        <label><input type="checkbox" checked={publish} onChange={(event) => { setPublish(event.target.checked); changed() }}/> Map role to work:publish</label>
      </div>
      <dl className="authority-inspect"><div><dt>Authentication authorities</dt><dd>{grants.map((grant) => <code key={grant}>{grant}</code>)}</dd></div></dl>
    </div>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      if (!read && !publish) setObserved(true)
      report(observed && read && !publish)
    }}>Test reviewer operations</button>
    {checked && <Feedback title={read && !publish ? 'Reviewer bundle is least privilege' : 'Reviewer bundle fails contract'} tone={read && !publish ? 'trusted' : 'rejected'}>
      {'Read: ' + (read ? 'allowed' : 'denied') + '. Publish: ' + (publish ? 'allowed' : 'denied') + '.'}
    </Feedback>}
  </div>
}

const samples = [{ id: 'approved', label: 'Approved producer values' }, { id: 'unknown', label: 'Unknown / wrong-case values' }] as const
type Sample = (typeof samples)[number]['id']
function projected(source: Source, mapped: boolean, sample: Sample) {
  if (sample === 'unknown') return mapped ? '' : (source === 'db' ? 'ROLE_UNKNOWN' : 'SCOPE_Work:Read')
  return mapped ? internal : legacy[source]
}

export function AuthoritySources({ report }: Activity) {
  const [db, setDb] = useState(false)
  const [jwt, setJwt] = useState(false)
  const [sample, setSample] = useState<Sample>('approved')
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  function changed() { setChecked(false); report() }

  return <div className="mx-canvas auth-workbench authority-workbench" data-work="authority-sources">
    <LabHeading label="Producer comparison" title="Make both approved producers emit the same capability">
      Compare the current output, enable both explicit mappings, and verify the approved and unknown fixtures with the exact gate.
    </LabHeading>
    <Switcher label="Producer fixture" options={samples} value={sample} onChange={(value) => { setSample(value); changed() }}/>
    <div className="authority-lanes">
      {([{ source: 'db', checked: db, set: setDb, name: 'Database role code', label: 'Use approved database projection' },
        { source: 'jwt', checked: jwt, set: setJwt, name: 'JWT scope after verification', label: 'Use approved JWT mapping' }] as const).map(({ source, checked: mapped, set, name, label }) =>
        <div key={source}>
          <strong>{name}</strong>
          <code>{sample === 'approved' ? sourceValues[source] : source === 'db' ? 'unknown' : 'Work:Read'}</code>
          <label className="auth-toggle"><input type="checkbox" checked={mapped} onChange={(event) => { set(event.target.checked); changed() }}/> {label}</label>
          <span>{checked ? (projected(source, mapped, sample) || 'No projected authority') : 'Awaiting projection'}</span>
        </div>)}
    </div>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      const next = [...new Set([...seen, sample + ':' + db + ':' + jwt])]
      setSeen(next)
      report(['approved:false:false', 'approved:true:true', 'unknown:true:true'].every((key) => next.includes(key)))
    }}>Compare both projections</button>
    {checked && <Feedback title={db && jwt ? (sample === 'approved' ? 'Approved producers agree' : 'Unknown values did not become grants') : 'The exact gate rejects at least one producer'} tone={db && jwt ? 'trusted' : 'pending'}>
      {sources.map(({ id }) => (id === 'db' ? 'Database' : 'JWT') + ': ' + (projected(id, id === 'db' ? db : jwt, sample) === internal ? 'allowed' : 'denied') + '.').join(' ')}
    </Feedback>}
  </div>
}

const releaseFixtures = [
  { name: 'Approved database account', source: 'db', expected: 200 },
  { name: 'Approved verified JWT', source: 'jwt', expected: 200 },
  { name: 'Invalid bearer evidence', source: 'invalid', expected: 401 },
  { name: 'Verified unknown scope', source: 'unknown', expected: 403 },
  { name: 'Authenticated caller · no grants', source: 'empty', expected: 403 },
] as const

export function AuthorityRelease({ report }: Activity) {
  const [db, setDb] = useState(false)
  const [jwt, setJwt] = useState(false)
  const [strict, setStrict] = useState(true)
  const [checked, setChecked] = useState(false)
  const [sawFailure, setSawFailure] = useState(false)
  function changed() { setChecked(false); report() }
  const outcomes = releaseFixtures.map(({ source }) => {
    if (source === 'invalid') return 401
    if (!strict || (source === 'db' && db) || (source === 'jwt' && jwt)) return 200
    return 403
  })
  const ready = releaseFixtures.every(({ expected }, index) => expected === outcomes[index])

  return <div className="mx-canvas auth-workbench authority-workbench" data-work="authority-release">
    <LabHeading label="Release investigation" title="Fix the 403 without letting an unentitled caller through">
      Run the current regression fixtures. Repair the two trusted projections, keep the operation gate exact, and prove the negative cases still stop at the correct stage.
    </LabHeading>
    <div className="auth-controls">
      <label><input type="checkbox" checked={db} onChange={(event) => { setDb(event.target.checked); changed() }}/> Align database authorities</label>
      <label><input type="checkbox" checked={jwt} onChange={(event) => { setJwt(event.target.checked); changed() }}/> Align verified JWT authorities</label>
      <label><input type="checkbox" checked={strict} onChange={(event) => { setStrict(event.target.checked); changed() }}/> Require exact work:read (off requires only authentication)</label>
    </div>
    <ul className="auth-tests" aria-label="Authorization release results">{releaseFixtures.map(({ name, expected }, index) =>
      <li key={name}><span>{name}</span><span>Expect {expected}</span><strong data-allowed={checked && outcomes[index] === expected}>
        {checked ? outcomes[index] + ' · ' + (outcomes[index] === expected ? 'Pass' : 'Mismatch') : 'Pending'}
      </strong></li>)}</ul>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      if (!ready) setSawFailure(true)
      report(sawFailure && ready)
    }}>Run authorization release tests</button>
    {checked && <Feedback title={ready ? 'Authorization contract verified' : 'Authorization contract blocked'} tone={ready ? 'trusted' : 'rejected'}>
      {ready ? 'Only approved authenticated producers passed. Invalid evidence was challenged before grant evaluation.'
        : !strict ? 'Requiring only authentication allowed callers without the operation grant.' : 'The protected route still received a legacy authority from at least one approved producer.'}
    </Feedback>}
  </div>
}
