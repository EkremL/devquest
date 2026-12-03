import { useState } from 'react'
import { Braces, Cable, Database, Hammer, Server, Terminal } from 'lucide-react'
import { Feedback, LabHeading, Switcher, TechnicalPath } from './MissionPrimitives'
import type { ReportActivity } from './missionIds'
import './browser-boundary-lab.css'
import './routing-trust-lab.css'
import './finale-workshops.css'

type Activity = { report: ReportActivity }
const terminals = [
  { id:'shell', label:'Terminal Java', icon:Terminal, evidence:'java -version' },
  { id:'maven', label:'Maven runtime', icon:Hammer, evidence:'mvn -version' },
  { id:'ide', label:'Project SDK', icon:Braces, evidence:'Project Structure' },
] as const

export function ToolchainInspector({ report }: Activity) {
  const [versions, setVersions] = useState<Record<string,string>>({ shell:'25', maven:'21', ide:'21' })
  const [checked, setChecked] = useState<string[]>([])
  const [result, setResult] = useState<boolean>()
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="setup-env-tools">
    <LabHeading label="Toolchain alignment" title="Find which process is using the older JDK">The project compiles with release 25. Inspect each runtime, then align them and reproduce the build diagnosis.</LabHeading>
    <TechnicalPath label="Toolchain evidence" nodes={terminals.map(tool => ({
      ...tool, value:checked.includes(tool.id) ? 'JDK ' + versions[tool.id] : 'Inspect ' + tool.evidence,
      tone:!checked.includes(tool.id) ? 'quiet' : versions[tool.id] === '25' ? 'trusted' : 'rejected',
    }))} onSelect={id => { setChecked([...new Set([...checked,id])]); report() }}/>
    <div className="finale-grid">{terminals.map(tool => <label key={tool.id}>{tool.label} JDK
      <select value={versions[tool.id]} onChange={event => {
        setVersions({ ...versions, [tool.id]:event.currentTarget.value })
        setChecked(checked.filter(id => id !== tool.id)); setResult(undefined); report()
      }}><option>21</option><option>25</option></select></label>)}</div>
    <button type="button" className="primary-button" onClick={() => {
      const correct = checked.length === terminals.length && Object.values(versions).every(version => version === '25')
      setResult(correct); report(correct)
    }}>Check Java 25 build prerequisites</button>
    {result !== undefined && <Feedback title={result ? 'Toolchain aligned' : 'Java 25 prerequisites unresolved'} tone={result ? 'trusted' : 'pending'}>
      {checked.length < terminals.length ? 'Collect a fresh reading from each process after a configuration change.' : result ? 'The inspected shell, Maven process and project SDK all target JDK 25.' : 'Identify the mismatched process. Updating the project SDK alone cannot change a separately configured Maven launcher.'}
    </Feedback>}
  </div>
}

const dependencies = [
  ['HTTP security','spring-boot-starter-security','Builds the security integration on managed versions.'],
  ['JPA repository','spring-boot-starter-data-jpa','Supplies managed persistence and repository infrastructure.'],
  ['Bean Validation','spring-boot-starter-validation','Supplies a compatible validation implementation.'],
  ['JUnit and Spring testing','spring-boot-starter-test','Adds general test tooling under test scope.'],
  ['Generated accessors','lombok','Declare Lombok and configure its compiler processor separately.'],
] as const
const artifacts = dependencies.map(([, artifact]) => artifact)
export function DependencyPlan({ report }: Activity) {
  const [choices, setChoices] = useState<Record<string,string>>({})
  const [managed, setManaged] = useState(false)
  const [result, setResult] = useState<boolean>()
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="setup-env-dependencies">
    <LabHeading label="Maven dependency workbench" title="Resolve the required capabilities">Build the dependency plan for the fictional Report Ledger service. Map capabilities to the artifact that supplies them, then preserve Spring Boot dependency management.</LabHeading>
    <div className="finale-grid">{dependencies.map(([need, artifact, why]) => <label key={need}>{need}
      <select value={choices[need] ?? ''} onChange={event => { setChoices({ ...choices, [need]:event.currentTarget.value }); setResult(undefined); report() }}>
        <option value="">Choose artifact</option>{artifacts.map(value => <option key={value}>{value}</option>)}
      </select>{result !== undefined && <small>{choices[need] === artifact ? why : 'Check which dependency supplies this capability.'}</small>}</label>)}</div>
    <label><input type="checkbox" checked={managed} onChange={event => { setManaged(event.currentTarget.checked); setResult(undefined); report() }}/> Use Spring Boot 4.1 dependency management</label>
    <button type="button" className="primary-button" onClick={() => {
      const correct = managed && dependencies.every(([need, artifact]) => choices[need] === artifact)
      setResult(correct); report(correct)
    }}>Resolve dependency plan</button>
    {result !== undefined && <Feedback title={result ? 'Dependency plan resolves' : 'Dependency plan needs repair'} tone={result ? 'trusted' : 'pending'}>
      The fixture requires managed versions and each capability. Test scope stays separate from application runtime.
    </Feedback>}
  </div>
}

const profiles = [
  { id:'ide', label:'DataGrip', host:'127.0.0.1:55432', database:'report_ledger', credential:'Reader configured' },
  { id:'app', label:'Application', host:'127.0.0.1:5432', database:'report_ledger', credential:'App role configured' },
] as const
export function DatabaseConnectivity({ report }: Activity) {
  const [selected, setSelected] = useState<(typeof profiles)[number]['id']>('ide')
  const [port, setPort] = useState('5432')
  const [server, setServer] = useState(true)
  const [seenClient, setSeenClient] = useState(false)
  const [seenFailure, setSeenFailure] = useState(false)
  const [result, setResult] = useState('')
  const profile = profiles.find(row => row.id === selected)!
  const host = selected === 'ide' ? profile.host : '127.0.0.1:' + port
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="setup-env-postgres">
    <LabHeading label="PostgreSQL connection trace" title="Explain why DataGrip connects while the service cannot">The listeners are fictional. Inspect each client independently, reproduce the app failure, then make their intended server targets agree.</LabHeading>
    <Switcher label="Connection origin" options={profiles} value={selected} onChange={next => { setSelected(next); setResult(''); report() }}/>
    <label>Application port <select value={port} onChange={event => { setPort(event.currentTarget.value); setResult(''); report() }}><option>5432</option><option>55432</option></select></label>
    <label><input type="checkbox" checked={server} onChange={event => { setServer(event.currentTarget.checked); setResult(''); report() }}/> PostgreSQL listener is running</label>
    <TechnicalPath label="Connection path" nodes={[
      { id:'client', label:profile.label, icon:Server, value:host, tone:'identity' },
      { id:'listener', label:'PostgreSQL', icon:Cable, value:server ? 'Listening on 55432' : 'Stopped', tone:server ? 'trusted' : 'rejected' },
      { id:'database', label:profile.database, icon:Database, value:profile.credential, tone:'quiet' },
    ]}/>
    <button type="button" className="primary-button" onClick={() => {
      const connected = server && (selected === 'ide' || port === '55432')
      setResult(connected ? selected === 'ide' ? 'DataGrip connected' : 'Application connected' : 'Connection refused')
      if (selected === 'ide' && connected) setSeenClient(true)
      if (selected === 'app' && !connected) setSeenFailure(true)
      report(selected === 'app' && connected && seenClient && seenFailure)
    }}>Test selected connection</button>
    {result && <Feedback title={result} tone={result === 'Connection refused' ? 'pending' : 'trusted'}>A client profile supplies the host, port, database and credential. A working client does not populate a separate application profile.</Feedback>}
  </div>
}

const incidents = [
  { id:'annotation', label:'IDE cannot find generated getters', evidence:'Maven compile succeeds. The IDE build log shows processing disabled.', fix:'Enable IDE annotation processing', why:'The project already declares the compiler processor. The mismatch is local to the IDE build.' },
  { id:'resolver', label:'Maven cannot resolve a starter', evidence:'The artifact ID is valid. An offline run reports an empty local cache for the artifact.', fix:'Resolve through the approved Maven repository', why:'A version override does not supply a dependency absent from the cache.' },
  { id:'server', label:'Integration check cannot connect', evidence:'Compilation succeeds. PostgreSQL readiness reports no response at the test host and port.', fix:'Verify the dedicated test listener', why:'Build and database readiness are different failure stages.' },
] as const
export function EnvironmentDiagnostics({ report }: Activity) {
  const [selected, setSelected] = useState<(typeof incidents)[number]['id']>('annotation')
  const [expanded, setExpanded] = useState(false)
  const [result, setResult] = useState<boolean>()
  const [resolved, setResolved] = useState<string[]>([])
  const row = incidents.find(item => item.id === selected)!
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="setup-env-diagnostics">
    <LabHeading label="Diagnostic queue" title="Read a failing stage before changing the project">Compare the symptom with evidence from the component that failed. Select the smallest repair for each incident.</LabHeading>
    <Switcher label="Environment incident" options={incidents} value={selected} onChange={next => { setSelected(next); setExpanded(false); setResult(undefined); report() }}/>
    <button type="button" className="secondary-button" aria-expanded={expanded} onClick={() => { setExpanded(!expanded); setResult(undefined); report() }}>Inspect diagnostic evidence</button>
    {expanded && <><pre className="finale-code">{row.evidence}</pre><div className="mx-switcher">{incidents.map(choice => <button key={choice.id} type="button" onClick={() => {
      const correct = choice.id === selected
      const next = correct ? [...new Set([...resolved,selected])] : resolved
      setResult(correct); setResolved(next); report(correct && next.length === incidents.length)
    }}>{choice.fix}</button>)}</div></>}
    {result !== undefined && <Feedback title={result ? 'Repair matches diagnostic evidence' : 'Repair targets the wrong layer'} tone={result ? 'trusted' : 'pending'}>{row.why}</Feedback>}
  </div>
}

const runs = [
  { id:'core', label:'Core build and native database', evidence:'JDK and managed build verified. Dedicated PostgreSQL accepts an authenticated fixture query.', core:true, containers:false },
  { id:'future', label:'Container-backed test execution', evidence:'The runner is available, but its container runtime refuses the readiness check.', core:true, containers:false },
  { id:'broken', label:'Fresh machine with incompatible Maven JDK', evidence:'The terminal reports Java 25. Maven reports Java 21. Its release 25 build fails.', core:false, containers:false },
] as const
export function EnvironmentReadiness({ report }: Activity) {
  const [selected, setSelected] = useState<(typeof runs)[number]['id']>('core')
  const [goal, setGoal] = useState('Core milestone')
  const [result, setResult] = useState('')
  const [reviewed, setReviewed] = useState<string[]>([])
  const row = runs.find(run => run.id === selected)!
  return <div className="mx-canvas browser-boundary-lab routing-lab finale-lab" data-work="setup-env-final">
    <LabHeading label="Readiness gate" title="Decide which verification can run">Pair each evidence record with the milestone you need to run. Record one core-ready result, one deferred container run and one blocked build.</LabHeading>
    <Switcher label="Readiness report" options={runs} value={selected} onChange={next => { setSelected(next); setResult(''); report() }}/>
    <pre className="finale-code">{row.evidence}</pre>
    <label>Verification target <select value={goal} onChange={event => { setGoal(event.currentTarget.value); setResult(''); report() }}>
      <option>Core milestone</option><option>Container integration suite</option>
    </select></label>
    <button type="button" className="primary-button" onClick={() => {
      const outcome = !row.core ? 'Build blocked' : goal === 'Core milestone' ? 'Core development ready' : row.containers ? 'Integration ready' : 'Container verification deferred'
      const next = [...new Set([...reviewed,outcome])]
      setResult(outcome); setReviewed(next); report(next.includes('Core development ready') && next.includes('Container verification deferred') && next.includes('Build blocked'))
    }}>Evaluate readiness</button>
    {result && <Feedback title={result} tone={result === 'Core development ready' ? 'trusted' : 'pending'}>Record evidence at the scope of the selected target. Native PostgreSQL and the container runtime are separate prerequisites.</Feedback>}
  </div>
}
