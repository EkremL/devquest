import { useState } from 'react'
import { Database, Fingerprint, GitBranch, ShieldCheck } from 'lucide-react'
import { CodeSample } from './CodeSample'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './authorization-lab.css'
import './authorization-boundaries.css'
import './ownership-policy-lab.css'

type Activity = { report: ReportActivity }
type Subject = 'reader' | 'manager' | 'admin'
type DomainTask = { name: string; owner: string; team: Team }
type Team = 'North' | 'South'
const identities = [
  { id: 'reader', label: 'Ada · reader', account: 'ada' },
  { id: 'manager', label: 'Ben · manager', account: 'ben' },
  { id: 'admin', label: 'Jo · global reader', account: 'jo' },
] as const

const taskFixtures: DomainTask[] = [
  { name: 'Ada’s North task', owner: 'ada', team: 'North' },
  { name: 'Rui’s North task', owner: 'rui', team: 'North' },
  { name: 'Erin’s South task', owner: 'erin', team: 'South' },
]
const reasons = {
  grant: 'Common read grant missing',
  owner: 'Stored owner matches',
  global: 'Explicit global read applies',
  team: 'Current manager assignment matches',
  outside: 'No qualifying relationship',
  unavailable: 'Current manager scope unavailable',
} as const
type Decision = keyof typeof reasons

function decide(subject: Subject, task: DomainTask, managerTeam: Team | null, hasRead: boolean): Decision {
  if (!hasRead) return 'grant'
  if (task.owner === identities.find(({ id }) => id === subject)?.account) return 'owner'
  if (subject === 'admin') return 'global'
  if (subject !== 'manager') return 'outside'
  if (!managerTeam) return 'unavailable'
  return task.team === managerTeam ? 'team' : 'outside'
}
const isAllowed = (decision: Decision) => decision === 'owner' || decision === 'global' || decision === 'team'
const rosterCases = [
  { id: 'north-manager', label: 'North manager', role: 'ROLE_MANAGER', membership: 'Active North · manager', scope: true },
  { id: 'north-member', label: 'North member', role: 'ROLE_USER', membership: 'Active North · member', scope: false },
  { id: 'south-manager', label: 'South manager', role: 'ROLE_MANAGER', membership: 'Active South · manager', scope: false },
] as const
type RosterCase = (typeof rosterCases)[number]

export function TeamRoster({ report }: Activity) {
  const [fixture, setFixture] = useState<RosterCase>(rosterCases[0])
  const [inspected, setInspected] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  return <div className="mx-canvas auth-workbench team-workbench" data-work="team-roster">
    <LabHeading label="Team directory" title="Which relationship gives a manager scope over North?">
      Inspect three verified callers. All have the exact read grant, and none owns the selected North task.
    </LabHeading>
    <Switcher label="Roster fixture" options={rosterCases} value={fixture.id} onChange={(id) => {
      setFixture(rosterCases.find((option) => option.id === id) ?? rosterCases[0])
      setInspected(false); report()
    }}/>
    <TechnicalPath label="Evidence for a manager decision" nodes={[
      { id: 'role', label: 'Verified job authority', value: fixture.role, icon: Fingerprint, tone: 'identity' },
      { id: 'roster', label: 'Authoritative roster', value: inspected ? fixture.membership : 'Inspect assignment to resolve', icon: Database, tone: inspected ? 'trusted' : 'pending', boundary: true },
      { id: 'decision', label: 'Stored task · North', value: inspected ? (fixture.scope ? 'Manager scope matched' : 'Manager scope absent') : 'Awaiting evidence', icon: ShieldCheck, tone: inspected ? (fixture.scope ? 'trusted' : 'rejected') : 'quiet' },
    ]}/>
    <button className="primary-button" type="button" onClick={() => {
      const next = [...new Set([...seen, fixture.id])]
      setSeen(next); setInspected(true)
      report(next.length === rosterCases.length)
    }}>Resolve team assignment</button>
    {inspected && <Feedback title={fixture.scope ? 'North read scope confirmed' : 'North read scope denied'} tone={fixture.scope ? 'trusted' : 'rejected'}>
      {fixture.scope ? 'The verified manager role and the authoritative North assignment cover the stored task team.'
        : fixture.id === 'north-member' ? 'A teammate’s assignment identifies ordinary membership. It does not include manager scope.'
          : 'Management of South cannot satisfy the stored North relationship.'}
    </Feedback>}
  </div>
}

export function TeamScope({ report }: Activity) {
  const [subject, setSubject] = useState<Subject>('reader')
  const [hasRead, setHasRead] = useState(true)
  const [selected, setSelected] = useState<number | null>(null)
  const [seen, setSeen] = useState<string[]>([])
  const decision = selected === null ? null : decide(subject, taskFixtures[selected], 'North', hasRead)
  function changed() { setSelected(null); report() }
  return <div className="mx-canvas auth-workbench team-workbench" data-work="team-scope">
    <LabHeading label="Scope inspector" title="Compare who can read the same three task records">
      Inspect Ada’s own and teammate reads, Ben’s teammate and outside-team reads, and Jo’s global read. Verify that Jo still needs the common action grant.
    </LabHeading>
    <Switcher label="Verified task reader" options={identities} value={subject} onChange={(next) => { setSubject(next); changed() }}/>
    <label className="auth-toggle"><input type="checkbox" checked={hasRead} onChange={(event) => { setHasRead(event.target.checked); changed() }}/> Supply task:read to the selected caller</label>
    <ul className="policy-results" aria-label="Task decisions">{taskFixtures.map((task, index) => <li key={task.name}>
      <button type="button" className="secondary-button" aria-pressed={selected === index} onClick={() => {
        setSelected(index)
        const next = [...new Set([...seen, subject + ':' + hasRead + ':' + index])]
        setSeen(next)
        report(['reader:true:0', 'reader:true:1', 'manager:true:1', 'manager:true:2', 'admin:true:2', 'admin:false:2'].every((key) => next.includes(key)))
      }}>{task.name}</button>
      <div><span>Stored team · {task.team}</span><code>{selected === index && decision ? (isAllowed(decision) ? 'Allowed' : 'Denied') : 'Inspect decision'}</code></div>
    </li>)}</ul>
    {decision && <Feedback title={reasons[decision]} tone={isAllowed(decision) ? 'trusted' : 'rejected'}>
      {decision === 'grant' ? 'The action gate runs before any relationship or global entitlement.'
        : 'The outcome reflects this actor, the selected stored record, and the North management assignment.'}
    </Feedback>}
  </div>
}

const rosterSources = [{ id: 'current', label: 'Authoritative roster' }, { id: 'snapshot', label: 'Inspect login snapshot' }] as const
const teams = [{ id: 'North', label: 'North task' }, { id: 'South', label: 'South task' }] as const
export function TeamRefresh({ report }: Activity) {
  const [revision, setRevision] = useState(12)
  const [source, setSource] = useState<'current' | 'snapshot'>('current')
  const [team, setTeam] = useState<Team>('North')
  const [checked, setChecked] = useState(false)
  const [seen, setSeen] = useState<string[]>([])
  const old = source === 'snapshot' && revision === 13
  const managerTeam = revision === 12 ? 'North' : 'South'
  const assignment = source === 'snapshot' ? 'North' : managerTeam
  const decision = decide('manager', taskFixtures[team === 'North' ? 1 : 2], old ? null : assignment, true)
  function changed() { setChecked(false); report() }
  return <div className="mx-canvas auth-workbench team-workbench" data-work="team-refresh">
    <LabHeading label="Membership change timeline" title="A committed team move changes the next decision">
      First check Ben’s North scope. Move Ben to South, inspect the earlier login snapshot, then verify both current scopes.
    </LabHeading>
    <div className="team-revision" aria-live="polite">
      <div><small>Login snapshot · revision 12</small><strong>Ben manages North</strong></div>
      <div><small>Current roster · revision {revision}</small><strong>Ben manages {managerTeam}</strong></div>
    </div>
    <button className="secondary-button" type="button" disabled={revision === 13} onClick={() => { setRevision(13); changed() }}>Commit move to South</button>
    <Switcher label="Scope evidence" options={rosterSources} value={source} onChange={(next) => { setSource(next); changed() }}/>
    <Switcher label="Stored team fixture" options={teams} value={team} onChange={(next) => { setTeam(next); changed() }}/>
    <button className="primary-button" type="button" onClick={() => {
      const next = [...new Set([...seen, revision + ':' + source + ':' + team])]
      setSeen(next); setChecked(true)
      report(['12:current:North', '13:snapshot:North', '13:current:North', '13:current:South'].every((key) => next.includes(key)))
    }}>Verify scope at this revision</button>
    {checked && <Feedback title={old ? 'Stale snapshot held for refresh' : isAllowed(decision) ? 'Current scope allowed the read' : 'Current scope denied the read'} tone={isAllowed(decision) ? 'trusted' : 'rejected'}>
      {old ? 'The old snapshot still shows North. This policy requires current evidence, so no record is released on that basis.'
        : 'Authoritative management scope is ' + managerTeam + ', and the task belongs to ' + team + '.'}
    </Feedback>}
  </div>
}

const channels = [{ id: 'http', label: 'HTTP detail' }, { id: 'job', label: 'Internal export' }] as const
export function TeamPolicyCallers({ report }: Activity) {
  const [channel, setChannel] = useState<'http' | 'job'>('http')
  const [team, setTeam] = useState<Team>('North')
  const [step, setStep] = useState(0)
  const [seen, setSeen] = useState<string[]>([])
  const decision = decide('manager', taskFixtures[team === 'North' ? 1 : 2], 'North', true)
  function changed() { setStep(0); report() }
  return <div className="mx-canvas auth-workbench team-workbench" data-work="team-callers">
    <LabHeading label="Shared policy trace" title="Can both service callers explain the same decision?">
      Trace a North and South record from each entry point. Each path supplies the verified account and the same current roster.
    </LabHeading>
    <Switcher label="Service caller" options={channels} value={channel} onChange={(next) => { setChannel(next); changed() }}/>
    <Switcher label="Record fixture" options={teams} value={team} onChange={(next) => { setTeam(next); changed() }}/>
    <TechnicalPath label="Two entry points use one policy" nodes={[
      { id: 'channel', label: channel === 'http' ? 'Detail controller' : 'Local export worker', value: 'Ben · verified caller', icon: Fingerprint, tone: 'identity' },
      { id: 'service', label: 'TaskService', value: step > 0 ? 'Shared TeamReadPolicy invoked' : 'Waiting for call', icon: GitBranch, boundary: true, tone: step ? 'pending' : 'quiet' },
      { id: 'result', label: 'Before disclosure', value: step === 2 ? reasons[decision] : 'Awaiting policy', icon: ShieldCheck, tone: step === 2 ? (isAllowed(decision) ? 'trusted' : 'rejected') : 'quiet' },
    ]}/>
    <CodeSample language="java" wrap text={'return teamPolicy.canRead(verifiedCaller, task, currentRoster);'}/>
    <button className="primary-button" type="button" disabled={step === 2} onClick={() => {
      setStep(step + 1)
      if (!step) { report(); return }
      const next = [...new Set([...seen, channel + ':' + team])]
      setSeen(next)
      report(next.length === channels.length * teams.length)
    }}>{step ? 'Resolve shared policy' : 'Invoke the service'}</button>
    {step === 2 && <Feedback title={isAllowed(decision) ? 'Shared policy allowed the record' : 'Shared policy withheld the record'} tone={isAllowed(decision) ? 'trusted' : 'rejected'}>
      The call origin leaves the decision unchanged when the trusted inputs are the same.
    </Feedback>}
  </div>
}

type PolicyFixture = { label: string; subject: Subject; task: number; scope: Team | null; grant: boolean; expected: Decision }
const suites: { id: string; label: string; cases: PolicyFixture[] }[] = [
  { id: 'global', label: 'Global positive and missing-grant cases', cases: [
    { label: 'Global reader · South task', subject: 'admin', task: 2, scope: null, grant: true, expected: 'global' },
    { label: 'Global reader without common grant', subject: 'admin', task: 2, scope: 'North', grant: false, expected: 'grant' },
  ] },
  { id: 'ownership', label: 'Owner and non-owner cases', cases: [
    { label: 'Ada · own task with roster unavailable', subject: 'reader', task: 0, scope: null, grant: true, expected: 'owner' },
    { label: 'Ada · teammate task', subject: 'reader', task: 1, scope: 'North', grant: true, expected: 'outside' },
  ] },
  { id: 'membership', label: 'Manager move and unavailable roster', cases: [
    { label: 'Ben before move · North task', subject: 'manager', task: 1, scope: 'North', grant: true, expected: 'team' },
    { label: 'Ben after move · North task', subject: 'manager', task: 1, scope: 'South', grant: true, expected: 'outside' },
    { label: 'Ben after move · South task', subject: 'manager', task: 2, scope: 'South', grant: true, expected: 'team' },
    { label: 'Ben · roster unavailable', subject: 'manager', task: 1, scope: null, grant: true, expected: 'unavailable' },
  ] },
]

export function TeamRegression({ report }: Activity) {
  const [selected, setSelected] = useState<string[]>(['global'])
  const [checked, setChecked] = useState(false)
  const [observedIncomplete, setObservedIncomplete] = useState(false)
  const cases = suites.filter(({ id }) => selected.includes(id)).flatMap(({ cases }) => cases)
  const passed = cases.every(({ subject, task, scope, grant, expected }) => decide(subject, taskFixtures[task], scope, grant) === expected)
  const ready = passed && selected.length === suites.length

  return <div className="mx-canvas auth-workbench team-workbench" data-work="team-release">
    <LabHeading label="Policy coverage review" title="Does this test suite prove what happens after a team move?">
      Run the initial global checks. Add isolating ownership and membership groups, then verify all expected decisions against the same policy.
    </LabHeading>
    <div className="auth-controls">{suites.map(({ id, label }) => <label key={id}><input type="checkbox" checked={selected.includes(id)} onChange={(event) => {
      setSelected(event.target.checked ? [...selected, id] : selected.filter((item) => item !== id)); setChecked(false); report()
    }}/> {label}</label>)}</div>
    {checked && <ul className="auth-tests" aria-label="Team policy test results">{cases.map(({ label, subject, task, scope, grant, expected }) => {
      const actual = decide(subject, taskFixtures[task], scope, grant)
      return <li key={label}><span>{label}</span><span>{actual === expected ? 'Pass' : 'Mismatch'}</span><strong data-allowed={actual === expected}>{reasons[actual]}</strong></li>
    })}</ul>}
    <button className="primary-button" type="button" onClick={() => {
      setChecked(true)
      if (!ready) setObservedIncomplete(true)
      report(observedIncomplete && ready)
    }}>Run team policy tests</button>
    {checked && <Feedback title={ready ? 'Team policy coverage verified' : 'Team policy coverage incomplete'} tone={ready ? 'trusted' : 'rejected'}>
      {ready ? 'The suite distinguishes positive access, missing grants, ordinary membership, a revoked scope and unavailable evidence.'
        : 'Passing selected fixtures proves only those decisions. Add the missing groups to test all policy branches.'}
    </Feedback>}
  </div>
}
