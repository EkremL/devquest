import { useState } from 'react'
import { Database, Fingerprint, GitBranch, ShieldCheck } from 'lucide-react'
import { CodeSample } from './CodeSample'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './authorization-lab.css'
import './authorization-boundaries.css'
import './ownership-policy-lab.css'

type Activity = { report: ReportActivity }
type Action = 'read' | 'edit' | 'delete'
const tasks = [{ id: 'own', label: 'Ada’s task', owner: 'ada' }, { id: 'other', label: 'Ben’s task', owner: 'ben' }] as const
type TaskId = (typeof tasks)[number]['id']
const taskOwner = (id: TaskId) => tasks.find((task) => task.id === id)?.owner
function canAct(actor: string, owner: string | undefined, action: Action, grant: boolean, override = false) {
  return Boolean(owner && grant && (actor === owner || (action === 'read' && override)))
}
const operationOptions = [{ id: 'read', label: 'Read' }, { id: 'edit', label: 'Edit' }, { id: 'delete', label: 'Delete' }] as const

export function OwnershipEvidence({ report }: Activity) {
  const [task, setTask] = useState<TaskId>('own')
  const [unexpected, setUnexpected] = useState(false)
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const owner = taskOwner(task)
  const allowed = canAct('ada', owner, 'edit', true)
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench ownership-workbench" data-work="owner-evidence">
    <LabHeading label="Request evidence" title="Which two sources decide whether Ada owns this task?">
      Start with Ada’s verified edit grant. Trace her own task and Ben’s task, then inspect what happens when a title edit includes an unexpected ownership field.
    </LabHeading>
    <Switcher label="Stored task fixture" options={tasks} value={task} onChange={(next) => { setTask(next); changed() }}/>
    <label className="auth-toggle"><input type="checkbox" checked={unexpected} onChange={(event) => { setUnexpected(event.target.checked); changed() }}/> Include an ownership field in the edit schema fixture</label>
    <TechnicalPath label="Ownership proof sources" nodes={[
      { id: 'actor', label: 'Verified principal', value: 'Application account · ada', icon: Fingerprint, tone: 'identity' },
      { id: 'record', label: 'Authoritative task', value: 'Stored owner · ' + owner, icon: Database, tone: 'pending', boundary: true },
      { id: 'result', label: 'Protected edit guard', value: checked ? (unexpected ? 'Schema rejected before policy' : allowed ? 'Ownership confirmed' : 'Ownership denied') : 'Awaiting review', icon: ShieldCheck, tone: checked ? (allowed && !unexpected ? 'trusted' : 'rejected') : 'quiet' },
    ]}/>
    <button className="primary-button" type="button" onClick={() => {
      const next = [...new Set([...seen, unexpected ? 'schema' : task])]
      setChecked(true); setSeen(next)
      report(['own', 'other', 'schema'].every((key) => next.includes(key)))
    }}>Check ownership evidence</button>
    {checked && <Feedback title={unexpected ? 'Edit schema rejected the field' : allowed ? 'Owner keys match' : 'Trusted owner does not match'} tone={allowed && !unexpected ? 'trusted' : 'rejected'}>
      {unexpected ? 'The protected edit accepts title only. Ownership stays in the application’s domain model.'
        : allowed ? 'Ada’s application account matches the stored owner. The exact edit grant was supplied.'
          : 'The edit grant is present, but the authoritative owner is another account.'}
    </Feedback>}
  </div>
}

export function OwnershipOperations({ report }: Activity) {
  const [task, setTask] = useState<TaskId>('own')
  const [grant, setGrant] = useState(true)
  const [results, setResults] = useState<Partial<Record<Action, boolean>>>({})
  const [seen, setSeen] = useState<string[]>([])
  function changed() { setResults({}); report() }
  function run(action: Action) {
    const allowed = canAct('ada', taskOwner(task), action, grant)
    const next = [...new Set([...seen, task + ':' + grant + ':' + action])]
    setResults({ ...results, [action]: allowed })
    setSeen(next)
    report(['own:true:read', 'own:true:edit', 'own:true:delete', 'own:false:delete', 'other:true:edit'].every((key) => next.includes(key)))
  }
  return <div className="mx-canvas auth-workbench ownership-workbench" data-work="owner-operations">
    <LabHeading label="Operation contract" title="Does the same relationship authorize every operation?">
      Run each operation with its grant on Ada’s task. Then compare delete without its grant and edit on Ben’s task. Each row uses a fresh fictional record.
    </LabHeading>
    <Switcher label="Task fixture" options={tasks} value={task} onChange={(next) => { setTask(next); changed() }}/>
    <label className="auth-toggle"><input type="checkbox" checked={grant} onChange={(event) => { setGrant(event.target.checked); changed() }}/> Supply the exact grant for the operation under test</label>
    <ul className="policy-results" aria-label="Ownership operation fixtures">{operationOptions.map(({ id, label }) => {
      const result = results[id]
      return <li key={id}>
        <button type="button" className="secondary-button" onClick={() => run(id)}>Test {label.toLowerCase()}</button>
        <div role="status"><code>task:{id}</code><span>{result === undefined ? 'Awaiting fixture' : result
          ? ({ read: 'Owned record returned', edit: 'Title changed · owner preserved', delete: 'Owned record removed' })[id]
          : 'Denied · original record preserved'}</span></div>
      </li>
    })}</ul>
  </div>
}

const policies = [{ id: 'ordinary', label: 'Ordinary action grants' }, { id: 'exception', label: 'Add explicit cross-owner read' }] as const
export function OwnershipOverride({ report }: Activity) {
  const [policy, setPolicy] = useState<'ordinary' | 'exception'>('ordinary')
  const [action, setAction] = useState<Action>('read')
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const allowed = canAct('ada', 'ben', action, true, policy === 'exception')
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench ownership-workbench" data-work="owner-override">
    <LabHeading label="Exception workbench" title="How far does a narrowly approved administrator override extend?">
      This verified operator has ordinary grants and is looking at Ben’s task. Compare read with and without the exception, then verify that edit remains outside it.
    </LabHeading>
    <Switcher label="Operator grants" options={policies} value={policy} onChange={(next) => { setPolicy(next); changed() }}/>
    <Switcher label="Requested operation" options={operationOptions} value={action} onChange={(next) => { setAction(next); changed() }}/>
    <CodeSample language="java" wrap text={"boolean allowed = hasExactGrant && (isOwner\n    || action == READ && hasReadAnyGrant);"} />
    <button type="button" className="primary-button" onClick={() => {
      const next = [...new Set([...seen, policy + ':' + action])]
      setSeen(next); setChecked(true)
      report(['ordinary:read', 'exception:read', 'exception:edit'].every((key) => next.includes(key)))
    }}>Evaluate the exception</button>
    {checked && <Feedback title={allowed ? 'Read exception applied' : 'Ordinary scope still required'} tone={allowed ? 'trusted' : 'rejected'}>
      {allowed ? 'Both read entitlements are present. The exception leaves ownership intact.' : 'The selected permission set does not authorize this cross-owner operation.'}
    </Feedback>}
  </div>
}

const placement = [{ id: 'query', label: 'Scoped query' }, { id: 'service', label: 'Service policy' }] as const
export function OwnershipBoundary({ report }: Activity) {
  const [mode, setMode] = useState<'query' | 'service'>('query')
  const [step, setStep] = useState(0)
  const [seen, setSeen] = useState<string[]>([])
  return <div className="mx-canvas auth-workbench ownership-workbench" data-work="owner-boundary">
    <LabHeading label="Enforcement trace" title="Where does the same out-of-scope read stop?">
      Trace both paths for a verified reader and Ben’s task. Observe what reaches the service and whether the response can include a record.
    </LabHeading>
    <Switcher label="Enforcement placement" options={placement} value={mode} onChange={(next) => { setMode(next); setStep(0); report() }}/>
    <TechnicalPath label="Record access sequence" nodes={[
      { id: 'scope', label: 'Read request', value: 'Verified read grant · account ada', icon: Fingerprint, tone: 'identity' },
      { id: 'query', label: 'Repository', value: step ? (mode === 'query' ? 'Owner-scoped lookup · zero rows' : 'Loads internal policy inputs') : 'Awaiting lookup', icon: Database, boundary: true, tone: step ? 'pending' : 'quiet' },
      { id: 'decision', label: 'Decision', value: step === 2 ? (mode === 'query' ? 'Unavailable in caller scope' : 'Policy withheld record') : 'Awaiting decision', icon: GitBranch, tone: step === 2 ? 'rejected' : 'quiet' },
    ]}/>
    <button className="primary-button" type="button" disabled={step === 2} onClick={() => {
      setStep(step + 1)
      if (!step) { report(); return }
      const next = [...new Set([...seen, mode])]
      setSeen(next)
      report(next.length === placement.length)
    }}>{step ? 'Resolve access decision' : 'Advance to repository'}</button>
    {step === 2 && <Feedback title={mode === 'query' ? 'No record fetched outside scope' : 'Service denied before returning data'} tone="rejected">
      {mode === 'query' ? 'The record lookup applied the caller’s owner constraint and returned zero rows.'
        : 'The service evaluated stored ownership before any record could enter the response.'}
    </Feedback>}
  </div>
}

const responsePolicies = [{ id: 'conceal', label: 'Conceal existence' }, { id: 'distinguish', label: 'Distinguish forbidden' }] as const
const releaseFixtures = ['Owner edits with grant', 'Other account edits with grant', 'Edit of missing task', 'Owner edits without grant']
export function OwnershipRelease({ report }: Activity) {
  const [response, setResponse] = useState<'conceal' | 'distinguish'>('distinguish')
  const [atomic, setAtomic] = useState(false)
  const [checked, setChecked] = useState(false)
  const [compared, setCompared] = useState(false)
  const ready = response === 'conceal' && atomic
  function changed() { setChecked(false); report() }
  const statuses = [200, response === 'conceal' ? 404 : 403, 404, 403]

  return <div className="mx-canvas auth-workbench ownership-workbench" data-work="owner-release">
    <LabHeading label="Release sign-off" title="Conceal out-of-scope records and prove denied writes preserve state">
      Compare the response contracts. This endpoint must conceal a missing or out-of-scope task. An absent edit grant is rejected before lookup. Enable a conditional write to verify the mutation boundary.
    </LabHeading>
    <Switcher label="Response contract" options={responsePolicies} value={response} onChange={(next) => { setResponse(next); changed() }}/>
    <label className="auth-toggle"><input type="checkbox" checked={atomic} onChange={(event) => { setAtomic(event.target.checked); changed() }}/> Constrain the mutation by current owner</label>
    <ul className="auth-tests" aria-label="Release fixture outcomes">{releaseFixtures.map((label, index) => <li key={label}>
      <span>{label}</span><span>{checked ? statuses[index] : 'Pending'}</span>
      <strong>{!checked ? 'Awaiting check' : atomic ? (index ? 'State preserved' : 'Title changed') : 'Mutation proof missing'}</strong>
    </li>)}</ul>
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      if (response === 'distinguish') setCompared(true)
      report(compared && ready)
    }}>Verify ownership release</button>
    {checked && <Feedback title={ready ? 'Ownership contract verified' : 'Ownership contract incomplete'} tone={ready ? 'trusted' : 'rejected'}>
      {ready ? 'Missing and out-of-scope responses match, with the owner constraint enforced at mutation time.'
        : [response === 'distinguish' ? 'The distinct response would reveal which unavailable records exist.' : '',
            atomic ? '' : 'A conditional mutation is required to verify ownership when the write executes.'].filter(Boolean).join(' ')}
    </Feedback>}
  </div>
}
