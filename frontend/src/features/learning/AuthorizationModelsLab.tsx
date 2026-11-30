import { useState } from 'react'
import { Database, Fingerprint, GitBranch, LockKeyhole, Users } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './authorization-lab.css'

type Activity = { report: ReportActivity }
const jobRows = [
  { name: 'Dispatcher', role: true, grants: ['work:read', 'work:assign'] },
  { name: 'Auditor', role: false, grants: ['work:read'] },
  { name: 'Observer', role: false, grants: [] },
]
const modes = [{ id: 'role', label: 'Dispatcher role gate' }, { id: 'action', label: 'Exact action grants' }] as const
const actions = ['work:read', 'work:assign', 'work:export']

export function ModelMatrix({ report }: Activity) {
  const [mode, setMode] = useState<'role' | 'action'>('role')
  const [cell, setCell] = useState('')
  const [seen, setSeen] = useState<string[]>([])
  const choice = jobRows.flatMap((job) => actions.map((action) => ({
    job, action, id: job.name + ':' + action, allowed: mode === 'role' ? job.role : job.grants.includes(action),
  }))).find((entry) => entry.id === cell)

  return <div className="mx-canvas auth-workbench policy-workbench" data-work="model-matrix">
    <LabHeading label="Operations audit" title="Who inherits export when all routes use one role gate?">
      Inspect Dispatcher export under both policies, then check Auditor and Observer read under exact grants.
    </LabHeading>
    <Switcher label="Active authorization policy" options={modes} value={mode} onChange={(value) => { setMode(value); setCell(''); report() }}/>
    <table className="auth-matrix">
      <caption>Effective access · select a result to inspect its decision</caption>
      <thead><tr><th scope="col">Job</th>{actions.map((action) => <th scope="col" key={action}>{action.replace('work:', '')}</th>)}</tr></thead>
      <tbody>{jobRows.map((job) => <tr key={job.name}><th scope="row">{job.name}</th>{actions.map((action) => {
        const id = job.name + ':' + action
        const allowed = mode === 'role' ? job.role : job.grants.includes(action)
        return <td key={action}><button type="button" aria-pressed={cell === id} aria-label={job.name + ' ' + action} data-allowed={allowed} onClick={() => {
          const next = [...new Set([...seen, mode + ':' + id])]
          setSeen(next); setCell(id)
          report(['role:Dispatcher:work:export', 'action:Dispatcher:work:export', 'action:Auditor:work:read', 'action:Observer:work:read'].every((key) => next.includes(key)))
        }}>{allowed ? 'Allow' : 'Deny'}</button></td>
      })}</tr>)}</tbody>
    </table>
    {choice && <Feedback title={choice.job.name + ' · ' + (choice.allowed ? 'allowed' : 'denied')} tone={choice.allowed ? 'trusted' : 'rejected'}>
      {mode === 'role'
        ? (choice.allowed ? 'The job assignment covers this route, including any export routes that reuse this gate.' : 'The route requires Dispatcher membership even when the caller independently has an action grant.')
        : (choice.allowed ? 'The verified caller has the exact ' + choice.action + ' operation grant.' : 'The verified caller does not hold the exact ' + choice.action + ' grant.')}
    </Feedback>}
  </div>
}

const relationships = [
  { id: 'own', label: 'Own work', owner: 'Ada', team: 'South' },
  { id: 'team', label: 'Team work', owner: 'Ben', team: 'North' },
  { id: 'outside', label: 'Outside scope', owner: 'Ben', team: 'South' },
] as const
export function ModelRelationship({ report }: Activity) {
  const [work, setWork] = useState<(typeof relationships)[number]>(relationships[0])
  const [grant, setGrant] = useState(true)
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const relationship = work.owner === 'Ada' ? 'Owner matches' : work.team === 'North' ? 'Team matches' : 'No relationship'
  const allowed = grant && (work.owner === 'Ada' || work.team === 'North')
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench policy-workbench" data-work="model-relationship">
    <LabHeading label="Relationship trace" title="The read grant passed. Which work records are in scope?">
      Run the owner, team and out-of-scope fixtures, then remove the read grant on Ada’s own work.
    </LabHeading>
    <Switcher label="Stored record" options={relationships} value={work.id} onChange={(id) => {
      setWork(relationships.find((item) => item.id === id) ?? relationships[0]); changed()
    }}/>
    <label className="auth-toggle"><input type="checkbox" checked={grant} onChange={(event) => { setGrant(event.target.checked); changed() }}/> Verified caller has work:read</label>
    <TechnicalPath label="Scope of an authenticated read" nodes={[
      { id: 'caller', label: 'Verified caller', value: 'Ada · North member', icon: Fingerprint, tone: 'identity' },
      { id: 'record', label: 'Stored work', value: work.owner + ' · ' + work.team, icon: Database, tone: 'pending', boundary: true },
      { id: 'policy', label: 'Relationship check', value: checked ? (grant ? relationship : 'Skipped · missing read grant') : 'Awaiting evaluation', icon: Users, tone: checked ? (allowed ? 'trusted' : 'rejected') : 'quiet' },
    ]}/>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      const next = [...new Set([...seen, work.id + ':' + grant])]
      setSeen(next)
      report(['own:true', 'team:true', 'outside:true', 'own:false'].every((key) => next.includes(key)))
    }}>Evaluate record scope</button>
    {checked && <Feedback title={allowed ? relationship + ' · allowed' : 'Read denied'} tone={allowed ? 'trusted' : 'rejected'}>
      {!grant ? 'The action grant is evaluated before the relationship.' : allowed
        ? 'The read grant and the authoritative relationship both satisfy the rule.'
        : 'The stored owner and team are outside Ada’s approved scope.'}
    </Feedback>}
  </div>
}

const attributes = [
  { id: 'assigned', source: 'Subject directory', name: 'Export operator assigned' },
  { id: 'approved', source: 'Work repository', name: 'Stored export approval' },
  { id: 'window', source: 'Server clock', name: 'Release window open' },
] as const
type AttributeId = (typeof attributes)[number]['id']
export function ModelAttributes({ report }: Activity) {
  const [inputs, setInputs] = useState<Record<AttributeId, boolean | null>>({ assigned: true, approved: false, window: true })
  const [checked, setChecked] = useState(false)
  const [sawReject, setSawReject] = useState(false)
  const allowed = attributes.every(({ id }) => inputs[id] === true)

  return <div className="mx-canvas auth-workbench policy-workbench" data-work="model-attributes">
    <LabHeading label="Attribute rule builder" title="Which trusted inputs must agree before export?">
      Evaluate the initial rule. Repair the missing positive match at its source and replay the same export request.
    </LabHeading>
    <div className="auth-rule" aria-label="Export rule requires all predicates">
      {attributes.map(({ id, source, name }) => <label key={id}><small>{source}</small>{name}
        <select value={String(inputs[id])} onChange={(event) => {
          const value = event.target.value
          setInputs({ ...inputs, [id]: value === 'null' ? null : value === 'true' }); setChecked(false); report()
        }}>
          <option value="true">Yes</option><option value="false">No</option><option value="null">Unavailable</option>
        </select>
      </label>)}
    </div>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      if (!allowed) setSawReject(true)
      report(allowed && sawReject)
    }}>Evaluate export attributes</button>
    {checked && <Feedback title={allowed ? 'Export attributes satisfy policy' : 'Export has no positive match'} tone={allowed ? 'trusted' : 'rejected'}>
      {allowed ? 'The requested export and every authoritative attribute satisfy the conjunction.'
        : attributes.filter(({ id }) => inputs[id] !== true).map(({ id, source }) => source + (inputs[id] === null ? ' unavailable.' : ' supplied a negative value.')).join(' ')}
    </Feedback>}
  </div>
}

export function ModelEnforcement({ report }: Activity) {
  const [respect, setRespect] = useState(false)
  const [step, setStep] = useState(0)
  const [diagnosed, setDiagnosed] = useState(false)

  return <div className="mx-canvas auth-workbench policy-workbench" data-work="model-enforcement">
    <LabHeading label="Execution trace" title="Why did a denied request reach the repository?">
      The verified caller lacks the export grant. Inspect the decision and the vulnerable service handoff, then activate the service guard and verify it blocks the operation.
    </LabHeading>
    <label className="auth-toggle"><input type="checkbox" checked={respect} onChange={(event) => { setRespect(event.target.checked); setStep(0); report() }}/> Enforce the decision before export</label>
    <TechnicalPath label="Decision and enforcement timeline" nodes={[
      { id: 'principal', label: 'Authentication', value: 'Established caller', icon: Fingerprint, tone: 'identity' },
      { id: 'decision', label: 'Policy evaluates', value: step ? 'Deny · grant missing' : 'Awaiting decision', icon: GitBranch, tone: step ? 'rejected' : 'quiet' },
      { id: 'enforce', label: 'Service guard', value: step === 2 ? (respect ? 'Export blocked' : 'Decision ignored') : 'Awaiting enforcement', icon: LockKeyhole, boundary: true, tone: step === 2 ? (respect ? 'trusted' : 'rejected') : 'quiet' },
      { id: 'repo', label: 'Protected operation', value: step === 2 ? (respect ? 'Unreached' : 'Reached in model') : 'Awaiting enforcement', icon: Database, tone: step === 2 && !respect ? 'rejected' : 'quiet' },
    ]}/>
    <button className="primary-button" type="button" disabled={step === 2} onClick={() => {
      if (!step) { setStep(1); report(); return }
      setStep(2)
      if (!respect) setDiagnosed(true)
      report(respect && diagnosed)
    }}>{step ? 'Step into enforcement' : 'Step through policy'}</button>
    {step === 2 && <Feedback title={respect ? 'Deny was enforced' : 'Denied operation reached storage'} tone={respect ? 'trusted' : 'rejected'}>
      {respect ? 'The application applied the decision before any protected side effect.'
        : 'The policy was correct. Recording the decision without guarding the operation let execution continue.'}
    </Feedback>}
  </div>
}

const fixtures = [
  { name: 'Analyst reads scoped work', expected: true },
  { name: 'Analyst exports work', expected: false },
  { name: 'Assigned operator exports approved work', expected: true },
  { name: 'New operation without a policy', expected: false },
] as const
const vocabulary = [{ id: 'composite', label: 'Tenant-specific role bundles' }, { id: 'canonical', label: 'Stable jobs + exact operation grants' }] as const

export function ModelRollout({ report }: Activity) {
  const [scheme, setScheme] = useState<'composite' | 'canonical'>('composite')
  const [narrow, setNarrow] = useState(false)
  const [fallback, setFallback] = useState(false)
  const [checked, setChecked] = useState(false)
  const outcomes = [true, !narrow || scheme === 'composite', true, !fallback]
  const ready = outcomes.every((outcome, index) => outcome === fixtures[index].expected)
  function changed() { setChecked(false); report() }

  return <div className="mx-canvas auth-workbench policy-workbench" data-work="model-rollout">
    <LabHeading label="Release policy" title="Preserve the two required allows and close both unintended paths">
      Review a migration from composite roles carrying excess grants. Stabilize the naming scheme, narrow export, and test the fallback for a new operation.
    </LabHeading>
    <Switcher label="Grant design" options={vocabulary} value={scheme} onChange={(value) => { setScheme(value); changed() }}/>
    <div className="auth-controls">
      <label><input type="checkbox" checked={narrow} onChange={(event) => { setNarrow(event.target.checked); changed() }}/> Reserve work:export for export operators</label>
      <label><input type="checkbox" checked={fallback} onChange={(event) => { setFallback(event.target.checked); changed() }}/> Deny actions without a rule</label>
    </div>
    <ul className="auth-tests" aria-label="Release contract fixtures">{fixtures.map(({ name, expected }, index) =>
      <li key={name}><span>{name}</span><span>Expect {expected ? 'allow' : 'deny'}</span><strong data-allowed={checked && outcomes[index] === expected}>
        {checked ? (outcomes[index] === expected ? 'Pass' : 'Mismatch') + ' · ' + (outcomes[index] ? 'allow' : 'deny') : 'Pending'}
      </strong></li>)}</ul>
    <button className="primary-button" type="button" onClick={() => { setChecked(true); report(ready) }}>Run the rollout contract</button>
    {checked && <Feedback title={ready ? 'Rollout contract verified' : 'Rollout contract blocked'} tone={ready ? 'trusted' : 'rejected'}>
      {ready ? 'The named grants preserve legitimate work. Broader legacy bundles and unknown actions confer no access.'
        : [outcomes[1] ? 'Analyst export is still granted. Migrate the composite bundle and reserve export for operators.' : '',
            outcomes[3] ? 'The open fallback still permits new actions.' : ''].filter(Boolean).join(' ')}
    </Feedback>}
  </div>
}
