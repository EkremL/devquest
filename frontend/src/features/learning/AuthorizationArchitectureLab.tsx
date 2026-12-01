import { useState } from 'react'
import { Database, Fingerprint, GitBranch, ShieldCheck } from 'lucide-react'
import { CodeSample } from './CodeSample'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './authorization-lab.css'
import './authorization-boundaries.css'
import './architecture-lifecycle-lab.css'

type Activity = { report: ReportActivity }

const layers = [
  { id: 'ui', label: 'UI', title: 'Present appropriate actions', description: 'Display eligibility hints based on trusted responses.' },
  { id: 'entry', label: 'HTTP entry', title: 'Check the request grant', description: 'Use verified Authentication and the exact request capability.' },
  { id: 'service', label: 'Shared service', title: 'Enforce object scope', description: 'Combine the stored owner and current manager assignment.' },
  { id: 'storage', label: 'Repository', title: 'Constrain the operation', description: 'Keep the approved scope in the database operation.' },
] as const
type Layer = (typeof layers)[number]['id']

export function ArchitecturePlacement({ report }: Activity) {
  const [selected, setSelected] = useState<Layer>('ui')
  const [service, setService] = useState(false)
  const [storage, setStorage] = useState(false)
  const [audit, setAudit] = useState(false)
  const [seen, setSeen] = useState<Layer[]>([])
  const ready = service && storage
  const active = layers.find(({ id }) => id === selected) ?? layers[0]
  return <div className="mx-canvas auth-workbench architecture-workbench" data-work="architecture-placement">
    <LabHeading label="Boundary workbench" title="Which controls still apply when an internal worker reads a task?">
      Inspect the HTTP entry and the service. Add the two missing controls before approving the shared architecture.
    </LabHeading>
    <TechnicalPath label="Protected task architecture" nodes={layers.map((layer, i) => ({
      id: layer.id, label: layer.label, value: layer.title, icon: [Fingerprint, ShieldCheck, GitBranch, Database][i],
      boundary: layer.id === 'service', tone: layer.id === 'service' ? (service ? 'trusted' : 'pending') : 'identity',
    }))} selected={selected} onSelect={(id) => {
      const chosen = layers.find((layer) => layer.id === id)
      if (!chosen) return
      setSelected(chosen.id)
      setSeen([...new Set([...seen, chosen.id])])
      report()
    }}/>
    <div className="lab-inspect"><strong>{active.title}</strong><span>{active.description}</span></div>
    <div className="auth-controls">
      <label><input type="checkbox" checked={service} onChange={(event) => { setService(event.target.checked); setAudit(false); report() }}/> Enforce current object policy at the shared service</label>
      <label><input type="checkbox" checked={storage} onChange={(event) => { setStorage(event.target.checked); setAudit(false); report() }}/> Constrain storage access to the approved scope</label>
    </div>
    <button type="button" className="primary-button" onClick={() => { setAudit(true); report(ready && seen.includes('entry') && seen.includes('service')) }}>Review placement</button>
    {audit && <Feedback title={ready ? 'Shared enforcement is in place' : 'Review blocked at an unprotected boundary'} tone={ready ? 'trusted' : 'rejected'}>
      {ready ? 'HTTP and worker calls now converge on a protected service. The repository applies the approved scope.'
        : !service ? 'Entry eligibility cannot settle which stored tasks are in scope. The worker also needs a shared enforcement point.'
          : 'The repository needs the authorized scope at execution.'}
    </Feedback>}
  </div>
}

const traces = [
  { id: 'grant', label: 'Caller without read grant' },
  { id: 'owner', label: 'Verified owner' },
  { id: 'manager', label: 'Manager with current assignment' },
  { id: 'stale', label: 'Manager after reassignment' },
] as const
type Trace = (typeof traces)[number]['id']

export function ArchitectureTrace({ report }: Activity) {
  const [fixture, setFixture] = useState<Trace>('grant')
  const [step, setStep] = useState(0)
  const [seen, setSeen] = useState<Trace[]>([])
  const hasGrant = fixture !== 'grant'
  const allowed = hasGrant && fixture !== 'stale'
  const stop = hasGrant ? 2 : 1
  const done = step === stop
  return <div className="mx-canvas auth-workbench architecture-workbench" data-work="architecture-trace">
    <LabHeading label="Decision tracer" title="Read the first decisive boundary before checking the response">
      Trace each fictional caller. This endpoint conceals unavailable rows. A missing read grant stops earlier at HTTP entry.
    </LabHeading>
    <Switcher label="Caller fixture" options={traces} value={fixture} onChange={(next) => { setFixture(next); setStep(0); report() }}/>
    <TechnicalPath label="First decision and skipped work" nodes={[
      { id: 'grant', label: 'HTTP manager', value: step ? (hasGrant ? 'Read grant present' : 'Read grant missing') : 'Pending', icon: ShieldCheck, tone: step ? (hasGrant ? 'trusted' : 'rejected') : 'quiet' },
      { id: 'scope', label: 'Task policy', value: !hasGrant && done ? 'Skipped' : step < 2 ? 'Pending' : fixture === 'stale' ? 'Current assignment does not match' : fixture === 'owner' ? 'Stored owner matches' : 'Current manager assignment matches', icon: GitBranch, boundary: true, tone: step === 2 ? (allowed ? 'trusted' : 'rejected') : 'quiet' },
      { id: 'repository', label: 'Protected read', value: done ? (allowed ? 'Scoped query allowed' : 'Skipped') : 'Pending', icon: Database, tone: done && allowed ? 'trusted' : 'quiet' },
    ]}/>
    <button className="primary-button" type="button" disabled={done} onClick={() => {
      const nextStep = step + 1
      setStep(nextStep)
      const next = nextStep === stop ? [...new Set([...seen, fixture])] : seen
      setSeen(next)
      report(next.length === traces.length)
    }}>{step ? 'Evaluate object policy' : 'Evaluate HTTP entry'}</button>
    {done && <Feedback title={!hasGrant ? '403 · entry denied' : allowed ? '200 · authorized read' : '404 · task unavailable'} tone={allowed ? 'trusted' : 'rejected'}>
      {!hasGrant ? 'The verified caller lacks the operation grant.' : allowed ? 'The object rule authorizes the scoped repository read.' : 'Entry passed, but the earlier team assignment no longer authorizes the task.'}
    </Feedback>}
  </div>
}

const adapters = [{ id: 'request', label: 'HTTP AuthorizationManager' }, { id: 'method', label: 'Method permission evaluator' }] as const
export function ArchitectureAdapters({ report }: Activity) {
  const [adapter, setAdapter] = useState<'request' | 'method'>('request')
  const [configured, setConfigured] = useState({ request: false, method: false })
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const enabled = configured[adapter]
  return <div className="mx-canvas auth-workbench architecture-workbench" data-work="architecture-adapters">
    <LabHeading label="Adapter inspection" title="Connect two framework adapters to the decision they own">
      Verify each unconfigured hook, then connect both. The request match selects an operation, and the method adapter resolves the target through trusted application code.
    </LabHeading>
    <Switcher label="Adapter under review" options={adapters} value={adapter} onChange={(next) => { setAdapter(next); setChecked(false); report() }}/>
    <label className="auth-toggle"><input type="checkbox" checked={enabled} onChange={(event) => {
      setConfigured({ ...configured, [adapter]: event.target.checked }); setChecked(false); report()
    }}/> {adapter === 'request' ? 'Attach the request manager to the selected rule' : 'Register the evaluator on the method expression handler'}</label>
    <CodeSample language="java" wrap text={adapter === 'request'
      ? 'rules.requestMatchers(taskReadRequest)\n    .access(taskReadEntryManager);'
      : '@PreAuthorize("hasPermission(#taskId, \'Task\', \'read\')")'}/>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      const next = [...new Set([...seen, adapter + ':' + enabled])]
      setSeen(next)
      report(next.length === 4 && configured.request && configured.method)
    }}>Verify the adapter contract</button>
    {checked && <Feedback title={enabled ? (adapter === 'request' ? 'Request decision connected' : 'Object decision connected') : 'Framework hook missing'} tone={enabled ? 'trusted' : 'pending'}>
      {enabled ? (adapter === 'request' ? 'The selected request rule supplies Authentication and route context.' : 'The evaluator must load the authoritative task and call the shared policy.') : 'The exercise stops before protected work until the chosen hook is configured.'}
    </Feedback>}
  </div>
}

const callerPaths = [{ id: 'detail', label: 'HTTP detail' }, { id: 'worker', label: 'Internal review worker' }] as const
export function ArchitectureConsistency({ report }: Activity) {
  const [entry, setEntry] = useState<'detail' | 'worker'>('detail')
  const [shared, setShared] = useState(false)
  const [current, setCurrent] = useState(true)
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const ready = entry === 'detail' || shared
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench architecture-workbench" data-work="architecture-consistency">
    <LabHeading label="Service incident review" title="Why did the review worker stop while the detail path had a policy decision?">
      Verify the workers’ configuration, connect it to the same policy, and rerun with the current and moved assignment. The baseline stops until the worker has an authoritative policy link.
    </LabHeading>
    <Switcher label="Application entry point" options={callerPaths} value={entry} onChange={(next) => { setEntry(next); changed() }}/>
    <div className="auth-controls">
      <label><input type="checkbox" checked={shared} onChange={(event) => { setShared(event.target.checked); changed() }}/> Connect the worker to the shared service policy</label>
      <label><input type="checkbox" checked={current} onChange={(event) => { setCurrent(event.target.checked); changed() }}/> Current assignment matches the stored team</label>
    </div>
    <div className="lab-inspect"><strong>Service policy evidence</strong><span>{ready ? 'Verified account, current assignment and stored task' : 'Worker needs a trusted authorization decision source'}</span></div>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      const key = ready ? entry + ':' + current : 'unwired'
      const next = [...new Set([...seen, key])]
      setSeen(next)
      report(['detail:true', 'unwired', 'worker:true', 'worker:false'].every((item) => next.includes(item)))
    }}>Run the service case</button>
    {checked && <Feedback title={!ready ? 'Worker policy connection missing' : current ? 'Scoped read permitted' : 'Shared guard denied'} tone={ready && current ? 'trusted' : 'rejected'}>
      {!ready ? 'The inspection stopped before protected access without a verified policy boundary.'
        : current ? 'The operation has its required grant and current scope.' : 'Current scope is absent. No protected row is returned.'}
    </Feedback>}
  </div>
}

export function ArchitectureRelease({ report }: Activity) {
  const [reasons, setReasons] = useState(false)
  const [smoke, setSmoke] = useState(false)
  const [checked, setChecked] = useState(false)
  const [sawGap, setSawGap] = useState(false)
  const ready = reasons && smoke
  const coverage = [
    { test: 'Owner read · HTTP', stage: 'Scoped repository read', observed: true },
    { test: 'No read grant · HTTP and worker', stage: 'Operation grant denied · row untouched', observed: smoke },
    { test: 'Old assignment · HTTP and worker', stage: 'Object policy denied · row untouched', observed: smoke },
  ]
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench architecture-workbench" data-work="architecture-release">
    <LabHeading label="Release review" title="Prove the service can deny without exposing sensitive data">
      Review the baseline. Add decision evidence and the missing regression group, then inspect the release outcome.
    </LabHeading>
    <div className="auth-controls">
      <label><input type="checkbox" checked={reasons} onChange={(event) => { setReasons(event.target.checked); changed() }}/> Record the stage and reason code with the correlation ID</label>
      <label><input type="checkbox" checked={smoke} onChange={(event) => { setSmoke(event.target.checked); changed() }}/> Include both paths with a missing grant and a stale assignment</label>
    </div>
    <div className="lab-inspect"><strong>Internal event preview</strong><code>correlation=demo-17 operation=task.read {reasons && 'stage=object_policy reason=scope_unavailable'}</code></div>
    {checked && <ul className="auth-tests" aria-label="Architectural regression evidence">{coverage.map(({ test, stage, observed }) =>
      <li key={test}><span>{test}</span><span>{observed ? 'Covered' : 'Missing'}</span><strong data-allowed={observed}>{observed ? stage : 'No regression evidence'}</strong></li>
    )}</ul>}
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      if (!ready) setSawGap(true)
      report(ready && sawGap)
    }}>Review authorization release</button>
    {checked && <Feedback title={ready ? 'Authorization release verified' : 'Authorization release evidence incomplete'} tone={ready ? 'trusted' : 'rejected'}>
      {ready ? 'Both paths retain protected denial coverage, and the event is useful without retaining credential or task content.'
        : 'The release needs a decisive audit reason and regression cases that distinguish entry and object denials.'}
    </Feedback>}
  </div>
}
