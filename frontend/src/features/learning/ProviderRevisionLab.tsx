import { useState } from 'react'
import { Building2, Cable, Clock3, Fingerprint, KeyRound, Laptop, Server } from 'lucide-react'
import type { ReportActivity } from './missionIds'
import { Readout, Station } from './DistributedStation'
import './provider-revision-lab.css'

type Props = { report: ReportActivity }
const grantExpiry = 3
const start = { minute: 0, directoryEnabled: true, linked: true, queued: false, consoleSession: true }
type Lifecycle = typeof start
const checkpoints = ['provider-refused', 'console-retained', 'reports-retained', 'console-ended', 'reports-expired']

export function DirectoryDeliveryLab({ report }: Props) {
  const [model, setModel] = useState(start)
  const [observed, setObserved] = useState<string[]>([])
  const [notice, setNotice] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const complete = checkpoints.every(key => observed.includes(key))

  function operate(next: Lifecycle, event: string) {
    setModel(next)
    setNotice(event)
    setHistory(history => [...history.slice(-3), `T+${next.minute} · ${event}`])
    report()
  }

  function observe(service: 'provider' | 'console' | 'reports') {
    let key: string
    let event: string
    if (service === 'provider') {
      key = model.directoryEnabled ? 'provider-ready' : 'provider-refused'
      event = model.directoryEnabled ? 'Provider permits a new sign-in.' : 'Provider refuses new sign-in at the disabled account.'
    } else if (service === 'console') {
      key = !model.consoleSession ? 'console-ended' : !model.directoryEnabled && model.queued && !model.linked ? 'console-retained' : 'console-ready'
      event = model.consoleSession
        ? 'The existing Console session still opens. Console has not received a logout event.'
        : 'Console withholds the signed-in view after applying logout locally.'
    } else {
      key = model.minute >= grantExpiry ? 'reports-expired' : model.queued && !model.linked ? 'reports-retained' : 'reports-ready'
      event = model.minute < grantExpiry
        ? 'Reports permits the read under the unexpired local grant and its unchanged record policy.'
        : 'Reports refuses the grant at its expiration boundary.'
    }
    const next = observed.includes(key) ? observed : [...observed, key]
    setObserved(next)
    setNotice(event)
    setHistory(history => [...history.slice(-3), `T+${model.minute} · ${event}`])
    report(checkpoints.every(name => next.includes(name)))
  }

  return <Station title="Deliver logout without moving the grant’s clock." variant="provider-delivery-v3">
    <p>Pause delivery before disabling the employee. Compare the provider, Console session and locally verified report grant. Then restore delivery and advance to the grant’s expiration.</p>
    <div className="provider-delivery-control">
      <div className="provider-delivery-clock"><Clock3 size={20} aria-hidden="true"/><strong>T+{model.minute} min</strong><button type="button" disabled={model.minute >= grantExpiry} onClick={() => operate({ ...model, minute: model.minute + 1 }, 'The fixture clock advances. No message is delivered automatically.')}>Advance one minute</button></div>
      <div className="provider-delivery-link" data-phase={model.queued ? model.linked ? 'ready' : 'held' : 'idle'}>
        <Cable size={18} aria-hidden="true"/><strong>{model.queued ? model.linked ? 'Logout ready to deliver' : 'Logout held at provider' : 'No pending logout'}</strong>
        <button type="button" onClick={() => operate({ ...model, linked: !model.linked }, model.linked ? 'Notification delivery paused.' : 'Notification link restored. Queued logout still needs delivery.')}>{model.linked ? 'Pause notification link' : 'Restore notification link'}</button>
        <button type="button" disabled={!model.queued || !model.linked} className="ds-advance" onClick={() => operate({ ...model, queued: false, consoleSession: false }, 'Logout delivered. Console closes its session. Reports grant is unchanged.')}>Deliver queued logout</button>
      </div>
    </div>
    <div className="provider-actor-states">
      <div><Fingerprint size={19} aria-hidden="true"/><b>Provider directory</b><strong>{model.directoryEnabled ? 'Account active' : 'Account disabled'}</strong>
        <button type="button" disabled={!model.directoryEnabled} onClick={() => operate({ ...model, directoryEnabled: false, queued: true }, 'The provider disables the account and queues logout for Console.')}>Disable employee</button>
        <button type="button" onClick={() => observe('provider')}>Try new sign-in</button>
      </div>
      <div><Laptop size={19} aria-hidden="true"/><b>Console session store</b><strong>{model.consoleSession ? 'Local session open' : 'Local session closed'}</strong>
        <button type="button" onClick={() => observe('console')}>Open signed-in view</button>
      </div>
      <div><KeyRound size={19} aria-hidden="true"/><b>Reports verifier</b><strong>{model.minute < grantExpiry ? 'Grant expires at T+3' : 'Local grant expired'}</strong>
        <button type="button" onClick={() => observe('reports')}>Read with existing grant</button>
      </div>
    </div>
    <Readout tone={complete ? 'pass' : undefined}>{notice || 'Only the provider can disable the account. The other actors each own a separate state.'} {checkpoints.filter(key => observed.includes(key)).length}/5 observations.</Readout>
    {history.length > 0 && <ol className="provider-delivery-log" aria-label="Recent local observations">{history.map((row, index) => <li key={`${index}:${row}`}>{row}</li>)}</ol>}
    <small>Fictional delivery policy. Disabling this account queues a notification for Console. Reports verifies locally and does not consume that notification.</small>
    <div className="ds-tools"><button type="button" onClick={() => { setModel(start); setObserved([]); setNotice(''); setHistory([]); report() }}>Replay delivery</button></div>
  </Station>
}

type Plan = 'managed' | 'local' | 'custom'
type Owner = 'vendor' | 'platform' | 'product'
type Task = 'maintenance' | 'recovery' | 'authorization'
type Assignments = Partial<Record<Task, Owner>>
const plans = [
  { id: 'managed', name: 'Managed platform', capacity: 1, caption: 'External hosting · contracted maintenance' },
  { id: 'local', name: 'Self-hosted platform', capacity: 3, caption: 'Local hosting · upstream fixes, local rollout' },
  { id: 'custom', name: 'Custom provider', capacity: 6, caption: 'Local hosting · own implementation and rollout' },
] as const
const assignments = [
  { id: 'maintenance', name: 'Apply provider patches' },
  { id: 'recovery', name: 'Restore local access' },
  { id: 'authorization', name: 'Enforce record policy' },
] as const
const owners = [
  { id: 'vendor', name: 'Managed provider' },
  { id: 'platform', name: 'Platform team' },
  { id: 'product', name: 'Product team' },
] as const

export function ProviderOperationsLab({ report }: Props) {
  const [plan, setPlan] = useState<Plan>('managed')
  const [localOnly, setLocalOnly] = useState(false)
  const [task, setTask] = useState<Task>('maintenance')
  const [configured, setConfigured] = useState<Assignments>({})
  const [approved, setApproved] = useState<string[]>([])
  const [audit, setAudit] = useState<{ accepted: boolean; rows: string[] }>()
  const scenario = localOnly ? 'local' : 'managed'
  const candidate = plans.find(row => row.id === plan)!

  function review() {
    const available = localOnly ? 4 : 2
    const canHost = !(localOnly && plan === 'managed')
    const canStaff = candidate.capacity <= available
    const maintains = configured.maintenance === (plan === 'managed' ? 'vendor' : 'platform')
    const recovers = configured.recovery === 'platform'
    const governs = configured.authorization === 'product'
    const pass = canHost && canStaff && maintains && recovers && governs
    setAudit({ accepted: pass, rows: [
      canHost ? 'Hosting constraint met' : 'Hosting conflict: the provider boundary is external',
      canStaff ? 'Capacity covers the planned work' : `Staffing shortage: ${candidate.capacity} needed, ${available} available`,
      maintains ? 'Critical patch has a deployment owner' : 'Critical patch remains queued without the deployment owner',
      recovers ? 'On-call platform team restores the local integration' : 'Integration recovery is unowned',
      governs ? 'Reports checks the record under product policy' : 'Record authorization is unowned at Reports',
    ] })
    const next = pass && !approved.includes(scenario) ? [...approved, scenario] : approved
    setApproved(next)
    report(next.includes('managed') && next.includes('local'))
  }

  function clearAudit() { setAudit(undefined); report() }

  return <Station title="Give the platform a workable duty roster." variant="provider-operations-v3">
    <p>Compare two fictional operating contracts. The product must keep record authorization. Assign patch and recovery duties, then see what happens under each contract’s hosting and staffing constraints.</p>
    <div className="provider-contracts" role="group" aria-label="Organization constraints">
      <button type="button" aria-pressed={!localOnly} onClick={() => { setLocalOnly(false); clearAudit() }}>External hosting allowed · 2 shifts</button>
      <button type="button" aria-pressed={localOnly} onClick={() => { setLocalOnly(true); clearAudit() }}>Local hosting required · 4 shifts</button>
    </div>
    <div className="provider-candidates" role="group" aria-label="Platform candidates">{plans.map(row => <button key={row.id} type="button" aria-pressed={plan === row.id}
      onClick={() => { setPlan(row.id); clearAudit() }}>
      <Building2 size={17} aria-hidden="true"/><b>{row.name}</b><small>{row.caption}</small>
      <span>{row.capacity} shifts required</span>
    </button>)}</div>
    <div className="provider-roster">
      <div role="group" aria-label="Duties to assign">{assignments.map(row => <button key={row.id} type="button" aria-pressed={task === row.id}
        onClick={() => { setTask(row.id); report() }}><b>{row.name}</b><small>{owners.find(owner => owner.id === configured[row.id])?.name ?? 'Unassigned'}</small></button>)}</div>
      <div role="group" aria-label="Assign the selected duty">{owners.map(row => <button key={row.id} type="button" aria-label={`Assign to ${row.name}`} onClick={() => {
        setConfigured({ ...configured, [task]: row.id }); clearAudit()
      }}><Server size={16} aria-hidden="true"/>{row.name}</button>)}</div>
    </div>
    <div className="ds-tools"><button type="button" className="ds-advance" onClick={review}>Review duties under pressure</button></div>
    {audit && <ul className="provider-operations-audit" aria-label="Hosting, staffing and responsibility findings">{audit.rows.map(row => <li key={row}>{row}</li>)}</ul>}
    <Readout tone={audit ? audit.accepted ? 'pass' : 'hold' : undefined}>{audit ? audit.accepted ? 'This contract covers the operation and the resource policy.' : 'The incident exposed gaps in the plan. Change the deployment or duty roster.' : 'Compare the pressure test after switching contracts.'} {approved.length}/2 contracts verified.</Readout>
    <small>Shifts represent this fictional scenario’s support budget. They are not product pricing or vendor estimates.</small>
  </Station>
}
