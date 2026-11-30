import { useState } from 'react'
import { CodeXml, Fingerprint, GitBranch, LockKeyhole } from 'lucide-react'
import { CodeSample } from './CodeSample'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './authorization-lab.css'
import './authorization-boundaries.css'

type Activity = { report: ReportActivity }

export function MethodActivation({ report }: Activity) {
  const [configured, setConfigured] = useState(false)
  const [authority, setAuthority] = useState(false)
  const [observedMissing, setObservedMissing] = useState(false)
  const [observedDenied, setObservedDenied] = useState(false)
  const [checked, setChecked] = useState(false)
  function changed() { setChecked(false); report() }

  return <div className="mx-canvas auth-workbench method-workbench" data-work="method-activation">
    <LabHeading label="Managed bean inspector" title="What has to be active before the service can enforce its rule?">
      Inspect the unconfigured bean first. Enable method authorization and validate that the managed call denies without the publish grant and allows with it.
    </LabHeading>
    <div className="boundary-pair">
      <div><strong>Spring configuration</strong><label><input type="checkbox" checked={configured} onChange={(event) => { setConfigured(event.target.checked); changed() }}/> Enable method security</label>
        <CodeSample language="java" wrap text={'@Configuration\n' + (configured ? '@EnableMethodSecurity\n' : '') + 'class SecurityConfig {}'}/></div>
      <div><strong>Fictional verified caller</strong><label><input type="checkbox" checked={authority} onChange={(event) => { setAuthority(event.target.checked); changed() }}/> Grant report:publish</label>
        <span>Target: managed ReportService bean</span></div>
    </div>
    <TechnicalPath label="Managed method guard" nodes={[
      { id: 'entry', label: 'Service invocation', value: 'publish()', icon: CodeXml, tone: 'identity' },
      { id: 'advisor', label: 'Before-method advisor', value: configured ? 'Registered on managed bean' : 'Registration missing', icon: LockKeyhole, boundary: true, tone: configured ? 'trusted' : 'pending' },
      { id: 'body', label: 'Protected body', value: !checked ? 'Awaiting verification' : !configured ? 'Test stopped at setup' : authority ? 'Reached in fixture' : 'Stopped before execution', icon: GitBranch, tone: checked && configured ? (authority ? 'trusted' : 'rejected') : 'quiet' },
    ]}/>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      if (!configured) setObservedMissing(true)
      if (configured && !authority) setObservedDenied(true)
      report(observedMissing && observedDenied && configured && authority)
    }}>Verify the service guard</button>
    {checked && <Feedback title={!configured ? 'Method advisor is missing' : authority ? 'Guard allowed the invocation' : 'Guard denied before execution'} tone={configured && authority ? 'trusted' : 'rejected'}>
      {!configured ? 'The fixture stops before invocation when the advisor is missing. Enable the configuration and verify the managed boundary.'
        : authority ? 'The before-method check found the exact grant and permitted the protected body.'
        : 'The before-method check required report:publish. The body did not run.'}
    </Feedback>}
  </div>
}

const argumentCases = [{ id: 'weekly', label: 'weekly · approved report' }, { id: 'draft', label: 'draft · restricted report' }, { id: 'missing', label: 'unknown · no record' }] as const
type ArgumentCase = (typeof argumentCases)[number]['id']
const argumentEvidence = { weekly: 'Release approved', draft: 'Release restricted', missing: 'Record not found' }
export function MethodArguments({ report }: Activity) {
  const [argument, setArgument] = useState<ArgumentCase>('weekly')
  const [selected, setSelected] = useState('argument')
  const [inspected, setInspected] = useState(false)
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<ArgumentCase[]>([])
  const allowed = argument === 'weekly'

  return <div className="mx-canvas auth-workbench method-workbench" data-work="method-arguments">
    <LabHeading label="Expression input inspector" title="What does the service learn from the method argument?">
      Inspect the trusted policy input, then evaluate each key with the same verified caller. The key selects a record for the check.
    </LabHeading>
    <label className="boundary-select">Report key <select value={argument} onChange={(event) => {
      const next = argumentCases.find((item) => item.id === event.target.value)
      if (!next) return
      setArgument(next.id); setSelected('argument'); setChecked(false); report()
    }}>{argumentCases.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}</select></label>
    <TechnicalPath label="Method authorization input flow" nodes={[
      { id: 'argument', label: 'Bound argument', value: '#reportKey', icon: CodeXml, tone: 'identity' },
      { id: 'resolution', label: 'Policy lookup', value: 'Trusted report metadata', icon: Fingerprint, tone: 'pending', boundary: true },
      { id: 'decision', label: 'Guard', value: 'Established caller and record', icon: LockKeyhole, tone: 'quiet' },
    ]} selected={selected} onSelect={(id) => { setSelected(id); if (id === 'resolution') setInspected(true); report() }}/>
    <dl className="authority-inspect" aria-live="polite"><div><dt>Selected input</dt><dd>{selected === 'argument' ? 'reportKey = ' + argument
      : selected === 'resolution' ? argumentEvidence[argument] : 'Caller has report:read. The record must still be approved.'}</dd></div></dl>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      const next = [...new Set([...seen, argument])]
      setSeen(next)
      report(inspected && next.length === argumentCases.length)
    }}>Evaluate the bound key</button>
    {checked && <Feedback title={allowed ? 'Record approved for this call' : 'No approved record for this call'} tone={allowed ? 'trusted' : 'rejected'}>
      {argumentEvidence[argument] + '. The server resolved this evidence; the key itself grants no access.'}
    </Feedback>}
  </div>
}

const timings = [{ id: 'before', label: 'Before publish' }, { id: 'after', label: 'After a read' }] as const
export function MethodTiming({ report }: Activity) {
  const [timing, setTiming] = useState<'before' | 'after'>('before')
  const [accepted, setAccepted] = useState(false)
  const [step, setStep] = useState(0)
  const [seen, setSeen] = useState<string[]>([])
  const phases = timing === 'before'
    ? ['Check the publish grant', 'Execute allowed publish']
    : ['Resolve read result', 'Check returned visibility']
  const ended = step === 2 || (timing === 'before' && step === 1 && !accepted)
  const bodyRan = timing === 'before' ? step === 2 : step > 0
  function changed() { setStep(0); report() }

  return <div className="mx-canvas auth-workbench method-workbench" data-work="method-timing">
    <LabHeading label="Interception timeline" title="When can the guard still stop the method body?">
      Trace a denied publish before its body, then inspect a post-authorized read with an internal result and one with a public result.
    </LabHeading>
    <Switcher label="Secured invocation" options={timings} value={timing} onChange={(next) => { setTiming(next); setAccepted(false); changed() }}/>
    <label className="auth-toggle"><input type="checkbox" checked={accepted} onChange={(event) => { setAccepted(event.target.checked); changed() }}/>{timing === 'before' ? ' Caller has report:publish' : ' Returned report is public'}</label>
    <ol className="boundary-timeline" aria-label="Interception phases">
      <li data-ran={step > 0}><strong>{phases[0]}</strong><span>{step === 0 ? 'Pending' : timing === 'before' ? (accepted ? 'Allowed' : 'Denied') : 'Read body executed'}</span></li>
      <li data-ran={step === 2}><strong>{phases[1]}</strong><span>{step === 2 ? (accepted ? 'Allowed' : 'Result withheld') : ended ? 'Skipped' : 'Pending'}</span></li>
    </ol>
    <button className="primary-button" type="button" disabled={ended} onClick={() => {
      const nextStep = step + 1
      setStep(nextStep)
      if (nextStep === 1 && (timing === 'after' || accepted)) { report(); return }
      const next = [...new Set([...seen, timing + ':' + accepted])]
      setSeen(next)
      report(['before:false', 'after:false', 'after:true'].every((entry) => next.includes(entry)))
    }}>{step === 0 ? 'Run first phase' : 'Run second phase'}</button>
    {ended && <Feedback title={accepted ? 'Invocation allowed' : bodyRan ? 'Read body ran · result withheld' : 'Publish body never ran'} tone={accepted ? 'trusted' : 'rejected'}>
      {accepted ? 'The selected interception phase accepted its evidence.' : bodyRan
        ? 'The after-method decision withheld the returned object. The read itself had already happened.'
        : 'The before-method guard denied the method invocation before any publish side effect.'}
    </Feedback>}
  </div>
}

const entrypoints = [{ id: 'http', label: 'HTTP controller' }, { id: 'internal', label: 'Internal application call' }] as const

export function MethodEntrypoints({ report }: Activity) {
  const [entry, setEntry] = useState<'http' | 'internal'>('http')
  const [grant, setGrant] = useState(false)
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  function changed() { setChecked(false); report() }

  return <div className="mx-canvas auth-workbench method-workbench" data-work="method-entrypoints">
    <LabHeading label="Caller comparison" title="Which boundary protects the operation from both callers?">
      Each caller has its own verified Authentication. Trace the denied path from HTTP and the denied and allowed paths from the internal caller. Both call the same managed bean.
    </LabHeading>
    <Switcher label="Invocation origin" options={entrypoints} value={entry} onChange={(next) => { setEntry(next); changed() }}/>
    <label className="auth-toggle"><input type="checkbox" checked={grant} onChange={(event) => { setGrant(event.target.checked); changed() }}/> Caller has report:publish</label>
    <TechnicalPath label="Caller access to the shared service boundary" nodes={[
      { id: 'caller', label: 'Invocation origin', value: entry === 'http' ? 'HTTP entry authenticated' : 'Internal context established', icon: Fingerprint, tone: 'identity' },
      { id: 'proxy', label: 'Managed service guard', value: checked ? (grant ? 'Exact grant found' : 'Exact grant absent') : 'Awaiting call', icon: LockKeyhole, tone: checked ? (grant ? 'trusted' : 'rejected') : 'quiet', boundary: true },
      { id: 'body', label: 'Report operation', value: checked ? (grant ? 'Body reached' : 'Body skipped') : 'Awaiting decision', icon: CodeXml, tone: checked && grant ? 'trusted' : 'quiet' },
    ]}/>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      const next = [...new Set([...seen, entry + ':' + grant])]
      setSeen(next)
      report(['http:false', 'internal:false', 'internal:true'].every((key) => next.includes(key)))
    }}>Trace the caller to the service</button>
    {checked && <Feedback title={grant ? 'Shared policy allowed the call' : 'Shared policy denied the call'} tone={grant ? 'trusted' : 'rejected'}>
      {entry === 'http' ? 'The request gate established HTTP entry eligibility. The service evaluated the narrower operation grant.' : 'This caller used no HTTP route. It crossed the same managed service boundary with its own Authentication.'}
    </Feedback>}
  </div>
}

const methods = [{ id: 'http', label: 'HTTP-facing service entry' }, { id: 'batch', label: 'Internal batch service entry' }] as const
const mappings = [{ id: 'inline', label: 'Keep local expression' }, { id: 'shared', label: 'Delegate to @reportPolicy' }] as const

export function MethodRelease({ report }: Activity) {
  const [http, setHttp] = useState<'inline' | 'shared'>('inline')
  const [batch, setBatch] = useState<'inline' | 'shared'>('inline')
  const [checked, setChecked] = useState(false)
  const [sawDrift, setSawDrift] = useState(false)
  const ready = http === 'shared' && batch === 'shared'
  const mapping = { http, batch }
  function changed() { setChecked(false); report() }

  return <div className="mx-canvas auth-workbench method-workbench" data-work="method-release">
    <LabHeading label="Policy review" title="Unify two entry points after an approved grant change">
      The capability changed to report:publish. Both entry points still have local expressions for a retired grant. Inspect their results, delegate to one tested policy, and verify the boundary across both callers.
    </LabHeading>
    <div className="boundary-pair">{methods.map(({ id, label }) => {
      const shared = mapping[id] === 'shared'
      return <div key={id}><strong>{label}</strong><Switcher label={label + ' policy'} options={mappings} value={mapping[id]} onChange={(next) => {
        if (id === 'http') setHttp(next)
        else setBatch(next)
        changed()
      }}/>
        <CodeSample language="java" wrap text={shared ? '@PreAuthorize("@reportPolicy.canPublish(authentication, #key)")' : '@PreAuthorize("hasAuthority(\'report:publish-v1\')")'}/>
        <ul className="method-contract" aria-label={label + ' results'}>
          <li>{checked ? (shared ? 'Pass · approved grant allowed' : 'Mismatch · approved grant denied') : 'Approved caller · pending'}</li>
          <li>{checked ? 'Pass · unrelated grant denied' : 'Unrelated grant · pending'}</li>
        </ul></div>
    })}</div>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      if (!ready) setSawDrift(true)
      report(sawDrift && ready)
    }}>Run the shared-policy tests</button>
    {checked && <Feedback title={ready ? 'Service policy contract verified' : 'Service policy contract has drift'} tone={ready ? 'trusted' : 'rejected'}>
      {ready ? 'Both managed entry points consult the same current allowlist before publish. The unrelated caller is still denied.'
        : 'At least one entry point still uses the retired grant. Keep the guard at each supported boundary and give the current capability one policy owner.'}
    </Feedback>}
  </div>
}
